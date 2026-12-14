// The page of a place the person cannot use (an editor's page, an administrator's): the stage with its title and what the
// place is, why it is closed and, for somebody who is not signed in, the way in; then the doors to what is open to
// everybody. A bare title and a line left the whole page empty.
import { canRegister } from "../../app/app-state.js";
import { t } from "../../app/browser-i18n.js";
import { doorsHtml, paintDoors } from "../../domain/doors.js";
import { icon } from "../../../shared/icons.js";
import { paintStage, stageHero, stageHtml } from "./stage.js";

/** Draws the page into `app`. `doors`: names of client/domain/doors.js; `offset`: the hero of the stage. */
export function drawGate(app, { title, text, message, signedIn, next, doors, offset = 0 }) {
  const way = signedIn
    ? ""
    : `<div class="hstack wrap"><a class="btn btn--primary" href="/login?next=${encodeURIComponent(next)}">${t("Sign in")}</a>${canRegister() ? `<a class="btn btn--ghost" href="/register">${t("Create account")}</a>` : ""}</div>`;
  const hero = stageHero(offset);
  app.innerHTML = `<div class="gate-page">${stageHtml({ hero, title, text })}
    <section class="card gate">${icon("lock", "i--lg")}<div><b>${message}</b>${way}</div></section>${doorsHtml(doors, offset)}</div>`;
  paintStage(app, hero);
  paintDoors(app, offset);
}
