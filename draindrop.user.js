// ==UserScript==
// @name         Draindrop
// @namespace    https://github.com/oooooooo/draindrop
// @version      0.9.0
// @description  Open 16 Raindrop bookmarks in new tabs and delete them — one click.
// @match        https://app.raindrop.io/*
// @grant        none
// @run-at       document-idle
// @homepageURL  https://github.com/oooooooo/draindrop
// @updateURL    https://raw.githubusercontent.com/oooooooo/draindrop/main/draindrop.user.js
// @downloadURL  https://raw.githubusercontent.com/oooooooo/draindrop/main/draindrop.user.js
// ==/UserScript==

(() => {
	const OPEN_LIMIT = 16;

	let btn, statusEl;

	function setStatus(msg) {
		if (statusEl) statusEl.textContent = msg;
	}

	function setBtn(label, disabled = false) {
		if (!btn) return;
		btn.textContent = label;
		btn.disabled = disabled;
	}

	function getArticles() {
		return [...document.querySelectorAll("article[data-id]")].slice(
			0,
			OPEN_LIMIT,
		);
	}

	function refreshCount() {
		const total = document.querySelectorAll("article[data-id]").length;
		const shown = Math.min(total, OPEN_LIMIT);
		setStatus(total > 0 ? `${total} found` : "No bookmarks found");
		setBtn(
			total > 0 ? `Open & Remove (${shown})` : "Open & Remove",
			total === 0,
		);
	}

	// Must stay synchronous — async would consume the user gesture token before
	// window.open and trigger the popup blocker on the second tab onwards.
	function onClickBtn() {
		const articles = getArticles();
		if (articles.length === 0) {
			setStatus("No bookmarks found");
			return;
		}

		setBtn("Running…", true);

		const ids = articles.map((a) => a.dataset.id);

		for (const article of articles) {
			const link = article.querySelector('[data-button="new_tab"]');
			if (link?.href) {
				window.open(link.href, "_blank", "noopener,noreferrer");
			}
		}

		setStatus(`Opened ${ids.length}`);

		deleteItems(ids);
	}

	async function deleteItems(ids) {
		for (let i = 0; i < ids.length; i++) {
			await new Promise((r) => setTimeout(r, 400));
			setStatus(`Removing ${i + 1} / ${ids.length}…`);
			document
				.querySelector(`article[data-id="${ids[i]}"] [data-button="remove"]`)
				?.click();
		}
		await new Promise((r) => setTimeout(r, 600));
		setStatus("Done!");
		refreshCount();
	}

	function createUI() {
		if (document.getElementById("rd-open-remove")) return;

		const wrap = document.createElement("div");
		wrap.id = "rd-open-remove";
		Object.assign(wrap.style, {
			position: "fixed",
			bottom: "20px",
			right: "20px",
			zIndex: "99999",
			display: "flex",
			flexDirection: "column",
			alignItems: "flex-end",
			gap: "6px",
			fontFamily: "sans-serif",
		});

		statusEl = document.createElement("div");
		Object.assign(statusEl.style, {
			background: "rgba(0,0,0,.72)",
			color: "#fff",
			padding: "5px 10px",
			borderRadius: "6px",
			fontSize: "12px",
			whiteSpace: "nowrap",
		});
		statusEl.textContent = "Loading…";

		btn = document.createElement("button");
		Object.assign(btn.style, {
			padding: "10px 16px",
			background: "#0069ff",
			color: "#fff",
			border: "none",
			borderRadius: "8px",
			cursor: "pointer",
			fontSize: "14px",
			fontWeight: "600",
			boxShadow: "0 3px 12px rgba(0,0,0,.28)",
		});
		btn.textContent = "Open & Remove";
		btn.disabled = true;
		btn.addEventListener("click", onClickBtn);

		wrap.appendChild(statusEl);
		wrap.appendChild(btn);
		document.body.appendChild(wrap);

		waitForArticles();
	}

	function waitForArticles() {
		if (document.querySelector("article[data-id]")) {
			refreshCount();
			return;
		}
		const observer = new MutationObserver(() => {
			if (document.querySelector("article[data-id]")) {
				observer.disconnect();
				refreshCount();
			}
		});
		observer.observe(document.body, { childList: true, subtree: true });
	}

	function tryInject() {
		if (document.body) {
			createUI();
		} else {
			document.addEventListener("DOMContentLoaded", createUI);
		}
	}

	tryInject();

	new MutationObserver(() => {
		if (document.body && !document.getElementById("rd-open-remove")) createUI();
	}).observe(document.documentElement, { childList: true });
})();
