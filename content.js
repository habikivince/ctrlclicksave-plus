/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 *
 * Dérivé de CtrlClickSave (Quaraxkad), MPL 2.0.
 * Ctrl + clic gauche sur une image : ouvre « Enregistrer sous ». */

"use strict";

// Attributs courants des scripts de chargement différé (lazy loading).
const LAZY_ATTRS = ["data-src", "data-original", "data-lazy-src", "data-url", "data-full", "data-hi-res-src"];

document.addEventListener("click", onClick, true);

function onClick(e) {
  // Uniquement Ctrl + clic gauche, sans autre touche de modification.
  if (e.button !== 0 || !e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;

  const url = findImageUrl(e);
  if (!url) return; // pas d'image : Ctrl + clic garde son comportement normal

  // Empêche à la fois les scripts du site ET l'ouverture du lien dans un nouvel onglet.
  e.preventDefault();
  e.stopPropagation();
  e.stopImmediatePropagation();

  send(url);
}

/* ---------- Recherche de l'image ---------- */

function findImageUrl(e) {
  const target = e.composedPath()[0]; // traverse aussi les Shadow DOM

  // 1. Clic directement sur une image.
  if (target instanceof HTMLImageElement) return imageUrl(target);

  // 2. Clic sur un calque vide posé au-dessus d'une image (Instagram, Facebook…).
  //    Seulement si l'élément cliqué ne contient pas de texte, pour ne pas
  //    détourner un Ctrl + clic sur un lien texte posé sur un fond illustré.
  if (target instanceof Element && target.textContent.trim() === "") {
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      if (el instanceof HTMLImageElement) {
        const u = imageUrl(el);
        if (u) return u;
      }
    }
    // 3. Image de fond CSS de l'élément cliqué.
    return backgroundUrl(target);
  }
  return null;
}

function imageUrl(img) {
  // Image réellement affichée (gère srcset et <picture>).
  let url = img.currentSrc || img.src || "";

  // Si un srcset propose une version plus grande, la préférer.
  const bigger = largestFromSrcset(img.getAttribute("srcset"));
  if (bigger) url = bigger;

  // Image provisoire d'un chargement différé : chercher la vraie adresse.
  if (!url || isPlaceholder(url)) {
    for (const a of LAZY_ATTRS) {
      const v = img.getAttribute(a);
      if (v) { url = v; break; }
    }
    const lazySet = largestFromSrcset(img.getAttribute("data-srcset"));
    if (lazySet) url = lazySet;
  }
  return absolute(url);
}

function largestFromSrcset(srcset) {
  if (!srcset) return null;
  let best = null, bestScore = 0;
  for (const part of srcset.trim().split(/\s*,\s+/)) {
    const [u, d = "1x"] = part.trim().split(/\s+/);
    const n = parseFloat(d);
    // Les descripteurs « w » (largeur) l'emportent sur les « x » (densité).
    const score = d.endsWith("w") ? n : n * 1e-3;
    if (u && n > 0 && score > bestScore) { best = u; bestScore = score; }
  }
  return best;
}

function isPlaceholder(url) {
  // Petite image en data: (pixel transparent, flou de prévisualisation…).
  return url.startsWith("data:") && url.length < 2000;
}

function backgroundUrl(el) {
  const bg = getComputedStyle(el).backgroundImage;
  const m = bg && bg.match(/url\(["']?(.*?)["']?\)/);
  return m ? absolute(m[1]) : null;
}

function absolute(url) {
  if (!url) return null;
  try { return new URL(url, document.baseURI).href; } catch { return null; }
}

/* ---------- Envoi au script d'arrière-plan ---------- */

async function send(url) {
  // Les images data: et blob: n'existent que dans la page : on les lit ici
  // et on transmet directement le contenu, que l'arrière-plan ne pourrait pas lire.
  if (url.startsWith("data:") || url.startsWith("blob:")) {
    try {
      const blob = await (await fetch(url)).blob();
      const ext = (blob.type.split("/")[1] || "png").split("+")[0].replace("jpeg", "jpg");
      browser.runtime.sendMessage({ blob, filename: "image." + ext });
      return;
    } catch (err) {
      console.warn("CtrlClickSave Plus : lecture de l'image impossible", err);
      return;
    }
  }
  browser.runtime.sendMessage({ url });
}
