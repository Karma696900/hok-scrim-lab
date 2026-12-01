// How the HOK draft works, under the list of series: the three rules, the competitive order drawn from the one the
// draft room plays (shared/draft-model.js), and the questions players type. Words for the players who read and for the
// search engines (owner, 2026-12-01: /scrims must come up on "hok draft simulator").
import { t } from "../../app/browser-i18n.js";
import { escapeHtml } from "../../lib/escape.js";
import { DRAFT_STEPS, PICK_ONLY_ORDER } from "../../../shared/draft-model.js";

const side = team => (team === "blue" ? t("Blue") : t("Red"));

/** "1 Blue, 2 Red, 2 Blue, 2 Red, 2 Blue, 1 Red": the pick order of the rules without bans, in runs. */
function pickRuns() {
  const runs = [];
  for (const team of PICK_ONLY_ORDER) {
    const last = runs.at(-1);
    if (last?.team === team) {
      last.count += 1;
    } else {
      runs.push({ team, count: 1 });
    }
  }
  return runs.map(run => `${run.count} ${side(run.team)}`).join(", ");
}

/** The 20 actions of Global Ban & Pick, each one a square of its side's colour, numbered and said in words. */
function orderHtml() {
  return `<ol class="sc-guide__order" aria-label="${escapeHtml(t("Order of the Global Ban & Pick draft"))}">${DRAFT_STEPS.map(
    (step, index) =>
      `<li class="sc-guide__step sc-guide__step--${step.team} sc-guide__step--${step.action}"><span>${index + 1}</span><b>${side(step.team)}</b> <i>${step.action === "ban" ? t("Ban") : t("Pick")}</i></li>`
  ).join("")}</ol>`;
}

const block = (heading, text) => `<h3>${escapeHtml(heading)}</h3><p>${escapeHtml(text)}</p>`;

export function draftRulesHtml() {
  const rules = [
    block(
      t("Global Ban & Pick"),
      t(
        "Ten bans and ten picks, in the order drawn below. Across a series, a team cannot pick again a hero it already played in an earlier game."
      )
    ),
    orderHtml(),
    block(
      t("Free For All"),
      t(
        "Ten picks and no bans, in this order: {order}. A hero can be taken only once in a game, by either side.",
        { order: pickRuns() }
      )
    ),
    block(
      t("Classic"),
      t(
        "The same order with no bans, but a hero only blocks its own side: both teams may play the same heroes. Online, each side sees only its own picks until the end."
      )
    )
  ];
  const questions = [
    block(
      t("Is the HOK draft simulator free?"),
      t("Yes. Every rule, every format and the history of your games are free.")
    ),
    block(
      t("Do I need an account?"),
      t("No. Press a quick start and the draft room opens; your series stay in this browser.")
    ),
    block(
      t("Does it follow the competitive order?"),
      t(
        "Yes. Global Ban & Pick drafts ten bans and ten picks in the competitive order shown above, and each team's heroes are used up across the series."
      )
    ),
    block(
      t("Can two teams draft online?"),
      t(
        "Yes. Share the room's link: each captain bans and picks from their own device, on a 30-second clock or with no timer."
      )
    )
  ];
  return `<section class="card sc-guide rise d-3" aria-labelledby="guide-title"><div class="card__head"><h2 id="guide-title">${escapeHtml(t("How the HOK draft works"))}</h2></div>${rules.join("")}<h2 class="sc-guide__faq">${escapeHtml(t("Questions"))}</h2>${questions.join("")}</section>`;
}
