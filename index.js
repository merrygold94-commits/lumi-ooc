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

  // 루미버스 채팅 입력창(textarea / contenteditable)을 찾아 내용을 삽입 (전송은 하지 않음)
  function insertTextToChatInput(textToInsert) {
    const cleanInsert = (textToInsert || "").trim();
    if (!cleanInsert) return;

    // 1순위: 화면 하단부의 textarea 탐색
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

      // React/Vue 등 프레임워크 제어 컴포넌트 값 강제 동기화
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

    // 2순위: contenteditable 입력창일 경우 대응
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

  // OOC 목록 & 추가/수정 팝업
  function openOocModal() {
    const existing = document.getElementById("spindle-ooc-modal");
    if (existing) existing.remove();

    let presets = loadPresets();
    let editingId = null; // null이면 목록 모드, "__NEW__"면 새 추가, 그 외 id면 수정 모드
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
      // 추가 또는 수정 화면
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

      // 기본 OOC 목록 화면
      const listHtml =
        presets.length === 0
          ? `<div style="text-align:center; padding:32px 12px; color:#9ca3af; font-size:13px;">
               저장된 OOC가 없습니다.<br/>우측 상단 <b>+</b> 버튼을 눌러 추가해 보세요.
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

      // 항목 클릭 시 채팅창에 내용 삽입 후 모달 닫기 (전송 X)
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

      // 수정 버튼
      box.querySelectorAll(".sooc-edit-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          editingId = btn.dataset.id;
          render();
        });
      });

      // 삭제 버튼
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

  // 하단 입력창 위 툴바(스패너와 점3개 사이)에 OOC 버튼 삽입
  function injectOocToolbarButton() {
    if (document.getElementById("spindle-ooc-toolbar-btn")) return;

    // 화면 하단(입력창 바로 위)에 위치한 아이콘 툴바 탐색
    const candidateBars = Array.from(document.querySelectorAll("div, nav")).filter((bar) => {
      const rect = bar.getBoundingClientRect();
      if (rect.width < 200 || rect.height === 0 || rect.top < window.innerHeight * 0.5) {
        return false;
      }
      const btns = Array.from(bar.children).filter((c) => c.tagName === "BUTTON");
      // ** , "" , 페르소나, 링크, 목록, 스패너, 점3개, 슬라이더 등 6~11개 버튼이 나열된 바
      return btns.length >= 6 && btns.length <= 12;
    });

    for (const bar of candidateBars) {
      if (bar.dataset.spindleOocBar === "1") continue;
      const btns = Array.from(bar.children).filter((c) => c.tagName === "BUTTON");

      // 뒤에서 3번째가 스패너(🔧), 뒤에서 2번째가 점3개(•••), 마지막이 슬라이더(🎛️)
      const wrenchBtn = btns[btns.length - 3];
      const dotsBtn = btns[btns.length - 2];
      if (!wrenchBtn || !dotsBtn) continue;

      bar.dataset.spindleOocBar = "1";

      const oocBtn = document.createElement("button");
      oocBtn.id = "spindle-ooc-toolbar-btn";
      oocBtn.type = "button";
      oocBtn.title = "OOC 프리셋";
      oocBtn.className = wrenchBtn.className;
      oocBtn.style.cssText = wrenchBtn.style.cssText;
      oocBtn.style.fontSize = "11px";
      oocBtn.style.fontWeight = "800";
      oocBtn.style.letterSpacing = "-0.3px";
      oocBtn.style.padding = "0 6px";
      oocBtn.style.minWidth = "32px";
      oocBtn.style.display = "inline-flex";
      oocBtn.style.alignItems = "center";
      oocBtn.style.justifyContent = "center";
      oocBtn.textContent = "OOC";

      oocBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openOocModal();
      });

      // 스패너(wrenchBtn) 다음, 점3개(dotsBtn) 바로 앞에 삽입
      bar.insertBefore(oocBtn, dotsBtn);
      break;
    }
  }

  let timer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(injectOocToolbarButton, 200);
  });

  injectOocToolbarButton();
  observer.observe(document.body, { childList: true, subtree: true });
}
