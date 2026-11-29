/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 *
 * Dérivé de CtrlClickSave (Quaraxkad), MPL 2.0. */

"use strict";

// Mode direct (Alt + clic) : Téléchargements/<DOSSIER>/<site>/<fichier>.
// Pour changer le nom du dossier, modifier cette ligne.
const DOSSIER = "Images";

// Adresses blob: temporaires à libérer une fois le téléchargement terminé.
const pending = new Map();

browser.runtime.onMessage.addListener((msg, sender) => {
  if (!msg) return;
  const direct = msg.mode === "direct";

  const options = {
    // Fenêtre de navigation privée : le téléchargement n'apparaît pas dans l'historique.
    incognito: Boolean(sender.tab && sender.tab.incognito),
    saveAs: !direct,
  };

  if (direct) {
    // Même nom = même image : on remplace au lieu de créer « image(1).jpg ».
    options.conflictAction = "overwrite";
  }

  // Image transmise sous forme de contenu (data: ou blob: de la page).
  if (msg.blob instanceof Blob) {
    const objUrl = URL.createObjectURL(msg.blob);
    options.url = objUrl;
    options.filename = direct ? directPath(msg.pageHost, msg.filename) : msg.filename;
    return browser.downloads
      .download(options)
      .then((id) => { pending.set(id, objUrl); })
      .catch((err) => { URL.revokeObjectURL(objUrl); logUnlessCancelled(err); });
  }

  // Image transmise par son adresse : seuls ces protocoles sont acceptés.
  if (typeof msg.url === "string" && /^(https?|ftp):/i.test(msg.url)) {
    options.url = msg.url;
    if (direct) options.filename = directPath(msg.pageHost, nameFromUrl(msg.url));
    return browser.downloads.download(options).catch(logUnlessCancelled);
  }
});

browser.downloads.onChanged.addListener((delta) => {
  if (delta.state && delta.state.current !== "in_progress" && pending.has(delta.id)) {
    URL.revokeObjectURL(pending.get(delta.id));
    pending.delete(delta.id);
  }
});

/* ---------- Chemins du mode direct ---------- */

function directPath(pageHost, name) {
  const site = clean(String(pageHost || "").replace(/^www\./, "")) || "fichiers-locaux";
  return `${DOSSIER}/${site}/${clean(name) || "image.jpg"}`;
}

function nameFromUrl(url) {
  const u = new URL(url);
  let name = "";
  try { name = decodeURIComponent(u.pathname.split("/").pop()); } catch { name = u.pathname.split("/").pop(); }
  if (!name) name = "image";
  if (!/\.[a-z0-9]{2,5}$/i.test(name)) {
    // Certains sites (X/Twitter…) donnent le format dans l'adresse : ?format=png
    const fmt = (u.searchParams.get("format") || "").toLowerCase();
    name += "." + (/^[a-z0-9]{2,5}$/.test(fmt) ? fmt : "jpg");
  }
  return name;
}

function clean(s) {
  // Caractères interdits dans un nom de fichier, points et espaces en bord de nom.
  return String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/^[\s.]+|[\s.]+$/g, "").slice(0, 150);
}

function logUnlessCancelled(err) {
  // Fermer la boîte « Enregistrer sous » rejette la promesse : ce n'est pas une erreur.
  if (!/cancel/i.test(String(err && err.message))) console.error("CtrlClickSave Plus :", err);
}
