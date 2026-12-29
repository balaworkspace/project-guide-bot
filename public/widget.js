// Project guide: <script src="https://SERVER/widget.js" data-project="portfolio" defer></script>
// Optional: data-theme="dark" or "auto" (default "light").
(() => {
  const script = document.currentScript;
  const projectId = script?.dataset.project;
  if (!projectId) return console.error("Project guide: add data-project to the script tag.");

  const theme = script.dataset.theme ?? "light";
  const api = `${new URL(script.src).origin}/api/projects/${encodeURIComponent(projectId)}`;
  const MAX_CHARS = 500;
  const HISTORY = 6;

  const css = `
    :host { --bg:#fff; --text:#16181d; --muted:#5a606b; --line:#dcdfe4; --soft:#f2f3f5; --link:var(--accent);
      all: initial; font: 400 15px/1.5 var(--guide-font, system-ui, sans-serif); color: var(--text); }
    :host([data-theme=dark]) { --bg:#15171b; --text:#eceef1; --muted:#a2a8b3; --line:#31353c; --soft:#22252b; --link:#a9bcff; color-scheme: dark; }
    @media (prefers-color-scheme: dark) {
      :host([data-theme=auto]) { --bg:#15171b; --text:#eceef1; --muted:#a2a8b3; --line:#31353c; --soft:#22252b; --link:#a9bcff; color-scheme: dark; }
    }
    * { box-sizing: border-box; }
    button, textarea { font: inherit; color: inherit; }
    button { cursor: pointer; }
    :focus-visible { outline: 2px solid var(--link); outline-offset: 2px; }
    [hidden] { display: none !important; }
    .launch { position: fixed; right: 20px; bottom: 20px; z-index: 2147483000; border: 0; border-radius: 8px;
      padding: 12px 18px; background: var(--accent); color: #fff; font-weight: 600; box-shadow: 0 4px 16px rgb(0 0 0 / .2); }
    .panel { position: fixed; right: 20px; bottom: 20px; z-index: 2147483000; display: flex; flex-direction: column;
      width: 380px; height: min(620px, calc(100dvh - 40px)); background: var(--bg); border: 1px solid var(--line);
      border-radius: 12px; overflow: hidden; box-shadow: 0 12px 40px rgb(0 0 0 / .18); }
    header { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-bottom: 1px solid var(--line); }
    header div { flex: 1; min-width: 0; }
    h2 { margin: 0; font-size: 16px; line-height: 1.3; }
    header p { margin: 2px 0 0; font-size: 13px; color: var(--muted); }
    .close { width: 36px; height: 36px; flex: none; border: 0; border-radius: 8px; background: none; padding: 9px; }
    .close:hover { background: var(--soft); }
    .close svg { display: block; width: 18px; height: 18px; }
    .log { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .msg { margin: 0; max-width: 92%; white-space: pre-wrap; overflow-wrap: anywhere; }
    .msg.user { align-self: flex-end; max-width: 85%; padding: 8px 12px; border-radius: 10px; background: var(--soft); }
    .msg.wait { color: var(--muted); }
    .log a { color: var(--link); font-weight: 600; align-self: flex-start; }
    .faqs { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
    .faqs button { text-align: left; padding: 8px 12px; border: 1px solid var(--line); border-radius: 8px; background: none; }
    .faqs button:hover { border-color: var(--link); }
    form { display: flex; align-items: flex-end; gap: 8px; padding: 12px 16px 8px; border-top: 1px solid var(--line); }
    textarea { flex: 1; min-width: 0; min-height: 42px; max-height: 120px; field-sizing: content; resize: none; padding: 9px 12px;
      border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font-size: 16px; line-height: 1.4; }
    textarea::placeholder { color: var(--muted); opacity: 1; }
    .send { min-height: 42px; border: 0; border-radius: 8px; padding: 0 16px; background: var(--accent); color: #fff; font-weight: 600; }
    .send:disabled { opacity: .55; cursor: default; }
    .note { margin: 0; padding: 0 16px 12px; font-size: 12px; line-height: 1.4; color: var(--muted); }
    @media (max-width: 480px) {
      .panel { inset: 0; width: auto; height: 100dvh; border: 0; border-radius: 0; }
    }`;

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  function start(project) {
    const host = el("project-guide");
    host.dataset.theme = theme;
    host.style.setProperty("--accent", project.accent);
    host.style.setProperty("--guide-font", getComputedStyle(document.body).fontFamily);
    const root = host.attachShadow({ mode: "open" });

    const launch = el("button", { className: "launch", type: "button", textContent: `Ask about ${project.name}` });
    const close = el("button", { className: "close", type: "button", ariaLabel: "Close" });
    close.innerHTML =
      '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    const log = el("div", { className: "log", tabIndex: 0, role: "log", ariaLabel: "Conversation" });
    const input = el("textarea", {
      rows: 1,
      maxLength: MAX_CHARS,
      placeholder: `Ask about ${project.name}`,
      ariaLabel: `Your question about ${project.name}`,
      enterKeyHint: "send",
    });
    const send = el("button", { className: "send", type: "submit", textContent: "Send" });
    const form = el("form", {}, input, send);
    const panel = el(
      "section",
      { className: "panel", role: "dialog", ariaLabel: `${project.name} guide`, hidden: true },
      el(
        "header",
        {},
        el("div", {}, el("h2", { textContent: project.name }), el("p", { textContent: project.tagline })),
        close,
      ),
      log,
      form,
      el("p", {
        className: "note",
        textContent: "AI can make mistakes. Questions it can’t answer are saved to improve this guide, so leave out personal details.",
      }),
    );
    root.append(el("style", { textContent: css }), launch, panel);
    document.body.append(host);

    const messages = [];
    let busy = false;

    const scrollDown = () => (log.scrollTop = log.scrollHeight);
    const say = (text, kind = "") => {
      const node = el("p", { className: `msg ${kind}`, dir: "auto", textContent: text });
      log.append(node);
      scrollDown();
      return node;
    };
    const showContact = () => {
      log.append(
        el("a", { href: project.contact.url, target: "_blank", rel: "noopener", textContent: project.contact.label }),
      );
      scrollDown();
    };
    const remember = (question, answer) =>
      messages.push({ role: "user", content: question }, { role: "assistant", content: answer });

    function answerFaq(faq) {
      if (busy) return;
      say(faq.q, "user");
      say(faq.a);
      remember(faq.q, faq.a);
    }

    async function ask(question) {
      const same = (a, b) => a.toLowerCase().replace(/[?.!\s]+$/, "") === b.toLowerCase().replace(/[?.!\s]+$/, "");
      const ready = project.faqs.find((faq) => same(faq.q, question));
      if (ready) return answerFaq(ready);

      busy = send.disabled = true;
      say(question, "user");
      const reply = say("Looking that up…", "wait");
      let answer = "";
      try {
        const response = await fetch(`${api}/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: [...messages.slice(-HISTORY), { role: "user", content: question }] }),
        });
        if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error);

        let finished = false;
        for await (const event of readLines(response.body)) {
          if (event.error) throw new Error(event.error);
          if (event.text) {
            const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
            answer += event.text;
            reply.className = "msg";
            reply.textContent = answer;
            if (atBottom) scrollDown();
          }
          if (event.done) {
            finished = true;
            if (!event.covered) showContact();
          }
        }
        if (!finished) throw new Error("cut_off");
        remember(question, answer);
      } catch (error) {
        const problem =
          {
            visitor_limit: "You’ve reached today’s question limit.",
            daily_limit: "This guide has reached its question limit for today.",
          }[error.message] ?? (answer ? "The answer was cut off." : "I can’t answer new questions right now.");
        reply.className = "msg";
        reply.textContent = `${answer ? `${answer}\n\n` : ""}${problem} The ready-made questions above still work, or you can get in touch.`;
        showContact();
      } finally {
        busy = send.disabled = false;
      }
    }

    say(project.greeting);
    log.append(
      el(
        "div",
        { className: "faqs" },
        ...project.faqs.map((faq) =>
          el("button", { type: "button", textContent: faq.q, onclick: () => answerFaq(faq) }),
        ),
      ),
    );

    const setOpen = (open) => {
      panel.hidden = !open;
      launch.hidden = open;
      (open ? input : launch).focus();
    };
    launch.onclick = () => setOpen(true);
    close.onclick = () => setOpen(false);
    panel.onkeydown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    input.onkeydown = (event) => {
      // isComposing: Enter is also used to pick a word on Hindi and Tamil keyboards.
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        form.requestSubmit();
      }
    };
    form.onsubmit = (event) => {
      event.preventDefault();
      const question = input.value.trim();
      if (!question || busy) return;
      input.value = "";
      ask(question);
    };
  }

  async function* readLines(body) {
    const reader = body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      const lines = (buffer + value).split("\n");
      buffer = lines.pop();
      for (const line of lines) if (line) yield JSON.parse(line);
    }
  }

  fetch(api)
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`status ${response.status}`))))
    .then(start)
    .catch((error) => console.error("Project guide could not start:", error));
})();
