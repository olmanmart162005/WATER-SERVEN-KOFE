import type Anthropic from '@anthropic-ai/sdk';
import { randomUUID } from 'node:crypto';
import { AppError } from '../../errors/app-error.js';
import type { ClienteMensajes } from './ia.interprete.js';

/**
 * Proveedor Google Gemini (plan gratuito) por REST, sin dependencias: POST /v1beta/models/{modelo}:generateContent.
 *
 * Traduce la conversación del intérprete (forma de mensajes de Anthropic) a `contents` de Gemini y la respuesta de
 * vuelta, de modo que el bucle, las funciones autorizadas y todas las validaciones del backend son las mismas para
 * cualquier proveedor. La clave va en la cabecera x-goog-api-key (nunca en la URL ni en los logs).
 */

type ParteGemini = {
  text?: string; thought?: boolean; thoughtSignature?: string;
  functionCall?: { name: string; id?: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; id?: string; response: Record<string, unknown> };
};
type ContenidoGemini = { role: 'user' | 'model'; parts: ParteGemini[] };
type RespuestaGemini = {
  candidates?: { content?: { parts?: ParteGemini[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
};

/** Partes originales del modelo, guardadas en el bloque para reenviarlas tal cual (Gemini exige sus thoughtSignature). */
const PARTES = Symbol('partesGemini');
const ID_ORIGINAL = Symbol('idGemini');
type BloqueConPartes = { [PARTES]?: ParteGemini[]; [ID_ORIGINAL]?: string };

const RECHAZO = new Set(['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION']);
const URL_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export class ClienteGemini implements ClienteMensajes {
  constructor(private readonly opciones: { apiKey: string; tiempoEsperaMs: number; fetch?: typeof fetch; esperaReintentoMs?: number }) {}

  async create(p: Anthropic.Beta.Messages.MessageCreateParamsNonStreaming): Promise<Anthropic.Beta.Messages.BetaMessage> {
    const cuerpo = {
      ...(typeof p.system === 'string' ? { systemInstruction: { parts: [{ text: p.system }] } } : {}),
      contents: this.contenidos(p.messages),
      tools: [{ functionDeclarations: (p.tools ?? []).map((t) => {
        const tool = t as Anthropic.Beta.Messages.BetaTool;
        return { name: tool.name, description: tool.description ?? '', parametersJsonSchema: tool.input_schema };
      }) }],
      toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
      generationConfig: { maxOutputTokens: p.max_tokens, ...nivelDeRazonamiento(p.model) },
    };
    // Un reintento corto si Google está saturado (429/500/503), habitual en el plan gratuito.
    for (let intento = 1; ; intento++) {
      let respuesta: Response;
      try {
        respuesta = await (this.opciones.fetch ?? fetch)(`${URL_BASE}/${encodeURIComponent(p.model)}:generateContent`, {
          method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': this.opciones.apiKey },
          body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(this.opciones.tiempoEsperaMs),
        });
      } catch (error) {
        if (error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
          throw new AppError('IA_TIEMPO_AGOTADO', 'El asistente tardó demasiado en responder. Intente de nuevo.');
        }
        throw new AppError('IA_NO_DISPONIBLE', 'No se pudo conectar con el proveedor de IA. Intente de nuevo.');
      }
      if (respuesta.ok) return this.mensaje((await respuesta.json()) as RespuestaGemini, p.model);
      const texto = await respuesta.text().catch(() => '');
      if (intento < 2 && [429, 500, 503].includes(respuesta.status)) {
        await new Promise((r) => setTimeout(r, this.opciones.esperaReintentoMs ?? 1500));
        continue;
      }
      throw errorHttp(respuesta.status, texto);
    }
  }

  private contenidos(mensajes: Anthropic.Beta.Messages.BetaMessageParam[]): ContenidoGemini[] {
    const nombres = new Map<string, { nombre: string; idOriginal?: string }>();
    return mensajes.map((m): ContenidoGemini => {
      if (typeof m.content === 'string') return { role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] };
      const bloques = m.content as (Anthropic.Beta.Messages.BetaContentBlockParam & BloqueConPartes)[];
      if (m.role === 'assistant') {
        for (const b of bloques) if (b.type === 'tool_use') nombres.set(b.id, { nombre: b.name, idOriginal: b[ID_ORIGINAL] });
        const originales = bloques.find((b) => b[PARTES])?.[PARTES];
        if (originales) return { role: 'model', parts: originales };
        return { role: 'model', parts: bloques.flatMap((b): ParteGemini[] => b.type === 'text' ? [{ text: b.text }]
          : b.type === 'tool_use' ? [{ functionCall: { name: b.name, args: b.input as Record<string, unknown> } }] : []) };
      }
      return { role: 'user', parts: bloques.flatMap((b): ParteGemini[] => {
        if (b.type === 'text') return [{ text: b.text }];
        if (b.type !== 'tool_result') return [];
        const llamada = nombres.get(b.tool_use_id);
        const texto = typeof b.content === 'string' ? b.content : '';
        let valor: unknown = texto;
        try { valor = JSON.parse(texto); } catch { /* texto plano: mensaje de error */ }
        return [{ functionResponse: { name: llamada?.nombre ?? 'desconocida', ...(llamada?.idOriginal ? { id: llamada.idOriginal } : {}),
          response: b.is_error ? { error: texto } : { result: valor } } }];
      }) };
    });
  }

  private mensaje(r: RespuestaGemini, modelo: string): Anthropic.Beta.Messages.BetaMessage {
    const candidato = r.candidates?.[0];
    const partes = candidato?.content?.parts ?? [];
    const rechazado = Boolean(r.promptFeedback?.blockReason) || RECHAZO.has(candidato?.finishReason ?? '');
    const contenido: (Record<string, unknown> & BloqueConPartes)[] = [];
    for (const parte of partes) {
      if (parte.thought) continue;
      if (parte.functionCall) {
        const bloque: Record<string, unknown> & BloqueConPartes = { type: 'tool_use', id: parte.functionCall.id ?? `gemini_${randomUUID()}`,
          name: parte.functionCall.name, input: parte.functionCall.args ?? {} };
        if (parte.functionCall.id) bloque[ID_ORIGINAL] = parte.functionCall.id;
        contenido.push(bloque);
      } else if (parte.text) contenido.push({ type: 'text', text: parte.text });
    }
    const primera = contenido.find((b) => b.type === 'tool_use');
    if (primera) primera[PARTES] = partes;
    const stop = rechazado ? 'refusal' : primera ? 'tool_use' : candidato?.finishReason === 'MAX_TOKENS' ? 'max_tokens' : 'end_turn';
    return { id: `gemini_${randomUUID()}`, type: 'message', role: 'assistant', model: modelo, content: rechazado ? [] : contenido,
      stop_reason: stop, stop_sequence: null, usage: { input_tokens: 0, output_tokens: 0 } } as unknown as Anthropic.Beta.Messages.BetaMessage;
  }
}

/**
 * Razonamiento mínimo para responder rápido: los modelos «lite» admiten MINIMAL (medido: ~0,5 s por llamada);
 * los demás Gemini 3+ usan LOW (MINIMAL da error en algunos). Antes de Gemini 3 el campo no existe.
 */
export function nivelDeRazonamiento(modelo: string) {
  if (!/^gemini-[3-9]/.test(modelo)) return {};
  return { thinkingConfig: { thinkingLevel: modelo.includes('lite') ? 'MINIMAL' : 'LOW' } };
}

/** Errores HTTP de Gemini → errores seguros; el cuerpo de Google no se expone al cliente. */
export function errorHttp(status: number, cuerpo: string): AppError {
  if (status === 401 || status === 403 || (status === 400 && /API[_ ]?KEY/i.test(cuerpo))) {
    return new AppError('IA_NO_CONFIGURADA', 'La clave de Gemini no es válida o no tiene acceso. Revise GEMINI_API_KEY en el servidor.');
  }
  if (status === 429) return new AppError('IA_NO_DISPONIBLE', 'Se alcanzó el límite gratuito del proveedor de IA. Intente en unos minutos.');
  if (status === 404) return new AppError('IA_NO_CONFIGURADA', 'El modelo configurado en IA_MODELO no existe en Gemini.');
  return new AppError('IA_NO_DISPONIBLE', 'El proveedor de IA no está disponible en este momento.');
}
