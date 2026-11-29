/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 *
 * Dérivé de CtrlClickSave (Quaraxkad), MPL 2.0. */

"use strict";

// Adresses blob: temporaires à libérer une fois le téléchargement terminé.
const pending = new Map();

browser.runtime.onMessage.addListener((msg, sender) => {
  // Fenêtre de navigation privée : le téléchargement n'apparaît pas dans l'historique.
  const incognito = Boolean(sender.tab && sender.tab.incognito);

  // Image transmise sous forme de contenu (data: ou blob: de la page).
  if (msg && msg.blob instanceof Blob) {
    const objUrl = URL.createObjectURL(msg.blob);
    return browser.downloads
      .download({ url: objUrl, filename: msg.filename, saveAs: true, incognito })
      .then((id) => { pending.set(id, objUrl); })
      .catch((err) => { URL.revokeObjectURL(objUrl); logUnlessCancelled(err); });
  }

  // Image transmise par son adresse : seuls ces protocoles sont acceptés.
  if (msg && typeof msg.url === "string" && /^(https?|ftp):/i.test(msg.url)) {
    return browser.downloads
      .download({ url: msg.url, saveAs: true, incognito })
      .catch(logUnlessCancelled);
  }
});

browser.downloads.onChanged.addListener((delta) => {
  if (delta.state && delta.state.current !== "in_progress" && pending.has(delta.id)) {
    URL.revokeObjectURL(pending.get(delta.id));
    pending.delete(delta.id);
  }
});

function logUnlessCancelled(err) {
  // Fermer la boîte « Enregistrer sous » rejette la promesse : ce n'est pas une erreur.
  if (!/cancel/i.test(String(err && err.message))) console.error("CtrlClickSave Plus :", err);
}
