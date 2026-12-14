/**
 * Web client: a chat shell that renders whatever A2UI surfaces the agent sends.
 *
 *   agent JSON ──► MessageProcessor (web_core) ──► <a2ui-surface> (Lit renderer)
 *   button press ◄── ActionPayload ◄── actionHandler ──► POST /api/action
 *
 * The client knows nothing about flights or hotels: every widget is described
 * by the agent at runtime using the A2UI v1.0 basic catalog.
 */
import {LitElement, css, html, nothing} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';
import {repeat} from 'lit/directives/repeat.js';
import {MessageProcessor} from '@a2ui/web_core';
import {basicCatalog, setMarkdownRenderer} from '@a2ui/web_core/catalogs/basic/v1';
import {renderMarkdown} from '@a2ui/markdown-it';
import '@a2ui/lit'; // registers <a2ui-surface>

setMarkdownRenderer(renderMarkdown);

type AnySurface = ReturnType<MessageProcessor['getSurface']>;

interface AgentResponse {
  reply: string;
  messages: Array<Record<string, any>>;
}

interface Turn {
  id: number;
  role: 'user' | 'agent';
  text: string;
  surfaceIds: string[];
  pending?: boolean;
}

const SUGGESTIONS = ['Plan a trip to Tokyo', 'Flights from London to Paris for 2 people', 'Hotels in Bali', 'What to see in New York'];

@customElement('travel-app')
export class TravelApp extends LitElement {
  private sessionId = crypto.randomUUID();
  private turnSeq = 0;
  private processor = new MessageProcessor([basicCatalog], action => this.sendAction(action));

  @state() private turns: Turn[] = [];
  @state() private surfaces = new Map<string, NonNullable<AnySurface>>();
  @state() private tripSurfaceId?: string;
  @state() private busy = false;
  @state() private error = '';
  @query('#input') private input!: HTMLInputElement;
  @query('.transcript') private transcript!: HTMLElement;

  connectedCallback() {
    super.connectedCallback();
    this.processor.onSurfaceCreated(s => {
      this.surfaces = new Map(this.surfaces).set(s.id, s);
      if (s.id.startsWith('trip-')) this.tripSurfaceId = s.id;
    });
    this.processor.onSurfaceDeleted(id => {
      const next = new Map(this.surfaces);
      next.delete(id);
      this.surfaces = next;
    });
    void this.call('/api/session', {}, null);
  }

  // ---------------------------------------------------------------- agent I/O

  private async sendChat(text: string) {
    const message = text.trim();
    if (!message || this.busy) return;
    this.input.value = '';
    await this.call('/api/chat', {message}, message);
  }

  private async sendAction(action: {name: string; surfaceId: string; sourceComponentId: string; context: Record<string, unknown>}) {
    await this.call('/api/action', {action}, null);
  }

  private async call(url: string, body: object, userText: string | null) {
    this.error = '';
    if (userText) this.pushTurn({role: 'user', text: userText, surfaceIds: []});
    const placeholder = this.pushTurn({role: 'agent', text: '', surfaceIds: [], pending: true});
    this.busy = true;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({sessionId: this.sessionId, ...body}),
      });
      if (!res.ok) throw new Error(`Agent returned ${res.status}`);
      const data = (await res.json()) as AgentResponse;

      const errors = this.processor.processMessagesWithErrors(data.messages);
      if (errors.length) console.warn('A2UI validation errors', errors);

      const newSurfaces = data.messages
        .map(m => m.createSurface?.surfaceId as string | undefined)
        .filter((id): id is string => !!id && !id.startsWith('trip-'));
      this.replaceTurn(placeholder.id, {...placeholder, text: data.reply, surfaceIds: newSurfaces, pending: false});
    } catch (e) {
      this.turns = this.turns.filter(t => t.id !== placeholder.id);
      this.error = `Couldn't reach the travel agent (${(e as Error).message}). Is it running on port 8787?`;
    } finally {
      this.busy = false;
    }
  }

  private pushTurn(t: Omit<Turn, 'id'>): Turn {
    const turn = {...t, id: ++this.turnSeq};
    this.turns = [...this.turns, turn];
    return turn;
  }

  private replaceTurn(id: number, turn: Turn) {
    this.turns = this.turns.map(t => (t.id === id ? turn : t));
  }

  protected updated(changed: Map<string, unknown>) {
    if (changed.has('turns')) {
      const last = this.renderRoot.querySelector('.turn:last-of-type');
      last?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  }

  // ---------------------------------------------------------------- render

  render() {
    const trip = this.tripSurfaceId ? this.surfaces.get(this.tripSurfaceId) : undefined;
    return html`
      <header>
        <div class="brand"><span class="logo">✈</span> Wayfarer <span class="tag">A2UI travel concierge</span></div>
        <button class="ghost" @click=${() => location.reload()}>New chat</button>
      </header>
      <main>
        <section class="chat">
          <div class="transcript">
            ${repeat(this.turns, t => t.id, t => this.renderTurn(t))}
            ${this.error ? html`<div class="error">${this.error}</div>` : nothing}
          </div>
          <div class="composer">
            <div class="chips">
              ${SUGGESTIONS.map(s => html`<button class="chip" ?disabled=${this.busy} @click=${() => this.sendChat(s)}>${s}</button>`)}
            </div>
            <form @submit=${(e: Event) => { e.preventDefault(); void this.sendChat(this.input.value); }}>
              <input id="input" autocomplete="off" placeholder="Ask for flights, hotels or places to visit…" ?disabled=${this.busy} />
              <button type="submit" class="send" ?disabled=${this.busy}>Send</button>
            </form>
          </div>
        </section>
        <aside>
          ${trip
            ? html`<a2ui-surface .surface=${trip}></a2ui-surface>`
            : html`<div class="empty"><strong>Your trip</strong><p>Pick flights, a hotel and places to visit. They'll collect here.</p></div>`}
          <p class="note">Demo data: airlines, hotels and prices are illustrative.</p>
        </aside>
      </main>
    `;
  }

  private renderTurn(t: Turn) {
    if (t.role === 'user') return html`<div class="turn user"><div class="bubble">${t.text}</div></div>`;
    return html`
      <div class="turn agent">
        <div class="avatar">✈</div>
        <div class="agent-body">
          ${t.pending ? html`<div class="bubble typing"><span></span><span></span><span></span></div>` : html`<div class="bubble">${t.text}</div>`}
          ${t.surfaceIds.map(id => {
            const s = this.surfaces.get(id);
            return s ? html`<div class="widget"><a2ui-surface .surface=${s}></a2ui-surface></div>` : nothing;
          })}
        </div>
      </div>
    `;
  }

  static styles = css`
    :host { display: flex; flex-direction: column; height: 100vh; }
    header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 24px; background: var(--panel); border-bottom: 1px solid var(--line);
    }
    .brand { font-weight: 700; font-size: 18px; display: flex; align-items: center; gap: 10px; }
    .logo { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: var(--brand); color: var(--brand-ink); }
    .tag { font-weight: 500; font-size: 13px; color: var(--muted); }
    main { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) 340px; min-height: 0; }
    .chat { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--line); }
    .transcript { flex: 1; overflow-y: auto; padding: 24px clamp(16px, 4vw, 48px); display: flex; flex-direction: column; gap: 18px; }
    .turn { display: flex; gap: 12px; max-width: 920px; width: 100%; margin: 0 auto; }
    .turn.user { justify-content: flex-end; }
    .user .bubble { background: var(--brand); color: var(--brand-ink); border-radius: 16px 16px 4px 16px; }
    .avatar { flex: none; width: 30px; height: 30px; border-radius: 50%; background: var(--brand-soft); color: var(--brand); display: grid; place-items: center; font-size: 14px; }
    .agent-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px; }
    .bubble { padding: 10px 14px; border-radius: 16px 16px 16px 4px; background: var(--panel); border: 1px solid var(--line); line-height: 1.45; width: fit-content; max-width: 100%; }
    .user .bubble { border: none; }
    .widget { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 16px; box-shadow: 0 1px 2px rgb(16 24 40 / 4%); }
    .typing { display: flex; gap: 4px; padding: 14px; }
    .typing span { width: 6px; height: 6px; border-radius: 50%; background: var(--muted); animation: blink 1.2s infinite; }
    .typing span:nth-child(2) { animation-delay: .2s; } .typing span:nth-child(3) { animation-delay: .4s; }
    @keyframes blink { 0%, 80%, 100% { opacity: .25; } 40% { opacity: 1; } }
    .composer { padding: 12px clamp(16px, 4vw, 48px) 20px; background: var(--bg); }
    .chips { display: flex; gap: 8px; flex-wrap: wrap; max-width: 920px; margin: 0 auto 10px; }
    .chip { border: 1px solid var(--line); background: var(--panel); color: var(--ink); border-radius: 999px; padding: 6px 12px; font: inherit; font-size: 13px; cursor: pointer; }
    .chip:hover:not(:disabled) { border-color: var(--brand); color: var(--brand); }
    form { display: flex; gap: 8px; max-width: 920px; margin: 0 auto; }
    input { flex: 1; font: inherit; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--line); background: var(--panel); outline: none; }
    input:focus { border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-soft); }
    button { font: inherit; cursor: pointer; }
    button:disabled { opacity: .55; cursor: default; }
    .send { border: none; border-radius: 12px; padding: 0 20px; background: var(--brand); color: var(--brand-ink); font-weight: 600; }
    .ghost { border: 1px solid var(--line); background: transparent; border-radius: 10px; padding: 6px 12px; color: var(--ink); }
    aside { padding: 20px; overflow-y: auto; background: var(--bg); }
    .empty { background: var(--panel); border: 1px dashed var(--line); border-radius: var(--radius); padding: 18px; color: var(--muted); }
    .empty strong { color: var(--ink); }
    .note { color: var(--muted); font-size: 12px; margin-top: 12px; }
    .error { color: #a4262c; background: #fdecec; border-radius: 10px; padding: 10px 14px; max-width: 920px; margin: 0 auto; width: 100%; }
    @media (max-width: 900px) {
      main { grid-template-columns: 1fr; }
      aside { display: none; }
    }
  `;
}
