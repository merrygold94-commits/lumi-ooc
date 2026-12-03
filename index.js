export function setup(ctx) {
  const OOC_STORAGE_KEY = "spindle_ooc_presets_v1";

  const DEFAULT_PRESETS = [
    {
      id: "ooc_default_1",
      title: "속마음·감정선 강조",
      content: "(OOC: 이번 턴에서는 캐릭터의 내면 독백과 미세한 표정·시선 변화를 평소보다 깊이 있게 묘사해 주세요.)"
    },
    {
      id: "ooc_default_2",
      title: "자연스러운 장면 전환",
      content: "(OOC: 현재 대화를 자연스럽게 마무리하고 다음 시간대/장소로 장면을 전환해 진행해 주세요.)"
    },
    {
      id: "ooc_default_3",
      title: "대사 비중 늘리기",
      content: "(OOC: 긴 서술보다는 두 사람의 티키타카와 생동감 있는 대사 위주로 템포감 있게 이어가 주세요.)"
    }
  ];

  function loadPresets() {
    try {
      const raw = localStorage.getItem(OOC_STORAGE_KEY);
      if (raw === null) {
        savePresets(DEFAULT_PRESETS);
        return [...DEFAULT_PRESETS];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [...DEFAULT_PRESETS];
    }
  }

  function savePresets(list) {
    try {
      localStorage.setItem(OOC_STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function insertTextToChatInput(textToInsert) {
    const cleanInsert = (textToInsert || "").trim();
    if (!cleanInsert) return;

    const textareas = Array.from(document.querySelectorAll("textarea")).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 100 && rect.height > 0 && rect.top > window.innerHeight * 0.4;
    });

    if (textareas.length > 0) {
      const target = textareas[textareas.length - 1];
      const existingVal = target.value || "";
      const nextVal = existingVal.trim()
        ? `${existingVal.replace(/\s+$/, "")}\n${cleanInsert}`
        : cleanInsert;

      const proto = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value");
      if (proto && proto.set) {
        proto.set.call(target, nextVal);
      } else {
        target.value = nextVal;
      }

      target.dispatchEvent(new Event("input", { bubbles: true }));
      target.dispatchEvent(new Event("change", { bubbles: true }));
      target.focus();
      try {
        target.setSelectionRange(nextVal.length, nextVal.length);
      } catch (_) {}
      return;
    }

    const editables = Array.from(document.querySelectorAll("[contenteditable='true']")).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 100 && rect.height > 0 && rect.top > window.innerHeight * 0.4;
    });

    if (editables.length > 0) {
      const target = editables[editables.length - 1];
      const existingText = (target.innerText || "").trim();
      target.innerText = existingText ? `${existingText}\n${cleanInsert}` : cleanInsert;
      target.dispatchEvent(new Event("input", { bubbles: true }));
      target.focus();
    }
  }

  function safeCloseModal(modal) {
    if (!modal || modal.dataset.closing === "1") return;
    modal.dataset.closing = "1";
    modal.style.opacity = "0";
    setTimeout(() => modal.remove(), 140);
  }

  function openOocModal() {
    const existing = document.getElementById("spindle-ooc-modal");
    if (existing) existing.remove();

    let presets = loadPresets();
    let editingId = null;
    const openedAt = Date.now();

    const modal = document.createElement("div");
    modal.id = "spindle-ooc-modal";
    modal.setAttribute(
      "style",
      [
        "position: fixed !important",
        "inset: 0 !important",
        "width: 100vw !important",
        "height: 100vh !important",
        "background: rgba(8, 8, 12, 0.84) !important",
        "backdrop-filter: blur(8px) !important",
        "z-index: 2147483647 !important",
        "display: flex !important",
        "align-items: center !important",
        "justify-content: center !important",
        "padding: 16px !important",
        "box-sizing: border-box !important",
        "pointer-events: auto !important",
        "transition: opacity 0.12s ease !important"
      ].join(";")
    );

    const box = document.createElement("div");
    box.setAttribute(
      "style",
      [
        "width: 100%",
        "max-width: 390px",
        "max-height: 82vh",
        "background: #1b1a23",
        "border: 1px solid rgba(255, 255, 255, 0.12)",
        "border-radius: 20px",
        "padding: 18px",
        "color: #f3f4f6",
        "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        "box-shadow: 0 24px 50px rgba(0, 0, 0, 0.78)",
        "display: flex",
        "flex-direction: column",
        "gap: 14px",
        "box-sizing: border-box"
      ].join(";")
    );
    modal.appendChild(box);
    document.documentElement.appendChild(modal);

    function escapeHtml(str) {
      return (str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function render() {
      if (editingId !== null) {
        const targetItem =
          editingId === "__NEW__"
            ? { title: "", content: "" }
            : presets.find((p) => p.id === editingId) || { title: "", content: "" };

        box.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:16px; font-weight:700; color:#ffffff;">
              ${editingId === "__NEW__" ? "새 OOC 추가" : "OOC 수정"}
            </span>
            <button id="sooc-close" type="button" style="
              background:transparent; border:none; color:#9ca3af; font-size:20px; cursor:pointer; padding:4px 8px;
            ">✕</button>
          </div>

          <div style="display:flex; flex-direction:column; gap:10px;">
            <div>
              <div style="font-size:12px; color:#9ca3af; margin-bottom:5px;">OOC 이름</div>
              <input id="sooc-form-title" type="text" placeholder="예: 속마음 묘사, 장면 전환" value="${escapeHtml(targetItem.title)}" style="
                width:100%; box-sizing:border-box; background:#121118; border:1px solid #374151;
                border-radius:10px; padding:10px 12px; color:#ffffff; font-size:14px; outline:none;
              " />
            </div>

            <div>
              <div style="font-size:12px; color:#9ca3af; margin-bottom:5px;">OOC 내용 (채팅창에 들어갈 문구)</div>
              <textarea id="sooc-form-content" rows="5" placeholder="(OOC: 지시할 내용을 입력하세요)" style="
                width:100%; box-sizing:border-box; background:#121118; border:1px solid #374151;
                border-radius:10px; padding:10px 12px; color:#f3f4f6; font-size:13px; line-height:1.5;
                resize:vertical; outline:none; font-family:inherit;
              ">${escapeHtml(targetItem.content)}</textarea>
            </div>
          </div>

          <div style="display:flex; gap:8px; margin-top:2px;">
            <button id="sooc-form-cancel" type="button" style="
              flex:1; padding:11px 0; border-radius:11px; border:none;
              background:#2e2c3a; color:#d1d5db; font-size:14px; font-weight:600; cursor:pointer;
            ">취소</button>
            <button id="sooc-form-save" type="button" style="
              flex:1; padding:11px 0; border-radius:11px; border:none;
              background:#8b5cf6; color:#ffffff; font-size:14px; font-weight:700; cursor:pointer;
            ">저장</button>
          </div>
        `;

        bindCloseButton();

        box.querySelector("#sooc-form-cancel").addEventListener("click", (e) => {
          e.stopPropagation();
          editingId = null;
          render();
        });

        box.querySelector("#sooc-form-save").addEventListener("click", (e) => {
          e.stopPropagation();
          const titleVal = box.querySelector("#sooc-form-title").value.trim();
          const contentVal = box.querySelector("#sooc-form-content").value.trim();
          if (!contentVal) return;

          const finalTitle = titleVal || contentVal.slice(0, 18);

          if (editingId === "__NEW__") {
            presets.unshift({
              id: "ooc_" + Date.now(),
              title: finalTitle,
              content: contentVal
            });
          } else {
            presets = presets.map((p) =>
              p.id === editingId ? { ...p, title: finalTitle, content: contentVal } : p
            );
          }
          savePresets(presets);
          editingId = null;
          render();
        });
        return;
      }

      const listHtml =
        presets.length === 0
          ? `<div style="text-align:center; padding:32px 12px; color:#9ca3af; font-size:13px;">
               저장된 OOC가 없습니다.<br/>우측 상단 <b>+ 추가</b> 버튼을 눌러 추가해 보세요.
             </div>`
          : presets
              .map(
                (item) => `
              <div class="sooc-item-card" data-id="${item.id}" style="
                background:#24222e; border:1px solid rgba(255,255,255,0.07);
                border-radius:13px; padding:12px 13px; cursor:pointer;
                display:flex; justify-content:space-between; align-items:flex-start; gap:10px;
              ">
                <div style="flex:1; min-width:0;">
                  <div style="font-size:14px; font-weight:700; color:#f3f4f6; margin-bottom:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    ${escapeHtml(item.title)}
                  </div>
                  <div style="font-size:12px; color:#9ca3af; line-height:1.45; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">
                    ${escapeHtml(item.content)}
                  </div>
                </div>
                <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
                  <button class="sooc-edit-btn" data-id="${item.id}" type="button" title="수정" style="
                    background:#2f2d3c; border:none; border-radius:7px; color:#c4b5fd;
                    font-size:12px; padding:5px 7px; cursor:pointer;
                  ">✎</button>
                  <button class="sooc-del-btn" data-id="${item.id}" type="button" title="삭제" style="
                    background:#2f2d3c; border:none; border-radius:7px; color:#fca5a5;
                    font-size:12px; padding:5px 7px; cursor:pointer;
                  ">✕</button>
                </div>
              </div>
            `
              )
              .join("");

      box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <span style="font-size:16px; font-weight:700; color:#ffffff;">OOC 프리셋</span>
            <span style="font-size:11px; color:#9ca3af; margin-left:6px;">누르면 입력창에 삽입</span>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <button id="sooc-add-btn" type="button" style="
              background:#8b5cf6; border:none; border-radius:9px; color:#ffffff;
              font-size:13px; font-weight:700; padding:5px 11px; cursor:pointer;
            ">+ 추가</button>
            <button id="sooc-close" type="button" style="
              background:transparent; border:none; color:#9ca3af; font-size:20px; cursor:pointer; padding:4px 8px;
            ">✕</button>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:8px; overflow-y:auto; max-height:58vh; padding-right:2px;">
          ${listHtml}
        </div>
      `;

      bindCloseButton();

      box.querySelector("#sooc-add-btn").addEventListener("click", (e) => {
        e.stopPropagation();
        editingId = "__NEW__";
        render();
      });

      box.querySelectorAll(".sooc-item-card").forEach((card) => {
        card.addEventListener("click", (e) => {
          if (e.target.closest("button")) return;
          e.preventDefault();
          e.stopPropagation();
          const found = presets.find((p) => p.id === card.dataset.id);
          if (found) {
            insertTextToChatInput(found.content);
          }
          safeCloseModal(modal);
        });
      });

      box.querySelectorAll(".sooc-edit-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          editingId = btn.dataset.id;
          render();
        });
      });

      box.querySelectorAll(".sooc-del-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          presets = presets.filter((p) => p.id !== btn.dataset.id);
          savePresets(presets);
          render();
        });
      });
    }

    function bindCloseButton() {
      const closeBtn = box.querySelector("#sooc-close");
      if (!closeBtn) return;
      ["pointerdown", "touchstart", "touchend", "click"].forEach((evtName) => {
        closeBtn.addEventListener(evtName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (Date.now() - openedAt < 300) return;
          if (evtName === "click" || evtName === "touchend") {
            safeCloseModal(modal);
          }
        });
      });
    }

    modal.addEventListener("click", (e) => {
      if (Date.now() - openedAt < 300) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.target === modal) {
        e.preventDefault();
        e.stopPropagation();
        safeCloseModal(modal);
      }
    });

    render();
  }

  // 입력창 바로 위 가로 툴바에서 스패너와 점3개 사이에 아이콘 버튼 삽입
  function injectOocToolbarButton() {
    if (document.getElementById("spindle-ooc-toolbar-btn")) return;

    // 1. 화면 하단 입력창(textarea)의 상단 좌표를 기준으로 바로 위 15~75px 높이 줄에 있는 버튼들을 수집
    const textareas = Array.from(document.querySelectorAll("textarea")).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 120 && r.height > 0 && r.top > window.innerHeight * 0.4;
    });

    if (textareas.length === 0) return;
    const inputRect = textareas[textareas.length - 1].getBoundingClientRect();

    // 입력창 상단 경계보다 위쪽 8px ~ 75px 사이에 가로로 놓인 모든 버튼 탐색
    const rowButtons = Array.from(document.querySelectorAll("button")).filter((btn) => {
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.height > 52) return false;
      const diffY = inputRect.top - r.bottom;
      return diffY >= -6 && diffY <= 68;
    });

    if (rowButtons.length < 4) return;

    // X좌표(왼쪽 -> 오른쪽) 순으로 정렬
    rowButtons.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);

    // 오른쪽 끝 3개 버튼: [스패너(뒤에서 3번째), 점3개(뒤에서 2번째), 슬라이더(맨 오른쪽)]
    const wrenchBtn = rowButtons[rowButtons.length - 3];
    const dotsBtn = rowButtons[rowButtons.length - 2];
    if (!wrenchBtn || !dotsBtn) return;

    // 스패너 버튼과 점3개 버튼의 공통 부모 또는 바로 인접한 래퍼 찾기
    const dotsTarget =
      dotsBtn.parentElement && dotsBtn.parentElement !== wrenchBtn.parentElement && dotsBtn.parentElement.children.length === 1
        ? dotsBtn.parentElement
        : dotsBtn;
    const container = dotsTarget.parentElement;
    if (!container) return;

    const oocBtn = document.createElement("button");
    oocBtn.id = "spindle-ooc-toolbar-btn";
    oocBtn.type = "button";
    oocBtn.title = "OOC 프리셋";
    oocBtn.className = wrenchBtn.className;
    oocBtn.style.cssText = wrenchBtn.style.cssText;
    oocBtn.style.display = "inline-flex";
    oocBtn.style.alignItems = "center";
    oocBtn.style.justifyContent = "center";

    // 다른 아이콘들과 동일한 16x16 선형 SVG 아이콘 (괄호 말풍선)
    oocBtn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
           fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        <path d="M10 8c-1.2 1-1.2 4 0 5"/>
        <path d="M14 8c1.2 1 1.2 4 0 5"/>
      </svg>
    `;

    oocBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openOocModal();
    });

    container.insertBefore(oocBtn, dotsTarget);
  }

  let timer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(injectOocToolbarButton, 200);
  });

  injectOocToolbarButton();
  observer.observe(document.body, { childList: true, subtree: true });
}
