import { test } from "node:test";
import assert from "node:assert/strict";
import { shareCard } from "./share-data.js";

const heroes = [
  {
    id: "533",
    name: "Agudo",
    image: "https://camp.example/agudo.png",
    roles: ["Marksman"],
    lanes: ["Jungle", "Farm Lane"],
    availableGlobal: true
  },
  {
    id: "199",
    name: "Devara",
    image: "https://camp.example/devara.png",
    roles: ["Fighter", "Mage"],
    lanes: ["Clash Lane"],
    availableGlobal: true
  },
  { id: "9", name: "Hidden", image: "x", roles: [], lanes: ["Jungle"], availableGlobal: false }
];

const list = {
  season: 16,
  lanes: [
    {
      lane: "Clash Lane",
      tiers: [{ label: "SS", heroes: [{ heroId: "199", source: "tournaments" }] }]
    },
    {
      lane: "Jungle",
      tiers: [
        { label: "S", heroes: [{ heroId: "533", source: "tournaments" }] },
        { label: "A", heroes: [{ heroId: "9", source: "editors" }] }
      ]
    }
  ]
};

const catalog = {
  stats: [{ id: 1, name: "Physical Attack", unit: "flat" }],
  items: [
    {
      id: 12,
      name: "Amble - Winter",
      price: 2100,
      imageId: "img-1",
      stats: [{ statId: 1, value: 80 }]
    }
  ],
  arcana: [{ id: 3, name: "Hunt", color: "red", stats: [] }],
  spells: []
};

function fakeStore(overrides = {}) {
  return {
    readHeroes: async () => heroes,
    readCatalog: async () => catalog,
    getHeroDetails: async id =>
      id === "199"
        ? { details: { art: { cover: "https://camp.example/devara-cover.jpg" } } }
        : null,
    competitiveGames: async () => [
      { picks: { blue: ["199"], red: [] }, blueTeam: "A", redTeam: "B", winner: "A" },
      { picks: { blue: [], red: ["199"] }, blueTeam: "A", redTeam: "B", winner: "A" },
      { picks: { blue: ["199"], red: [] }, blueTeam: "A", redTeam: "B", winner: "A" }
    ],
    getImage: async id =>
      id === "img-1" ? { mime: "image/webp", data: Buffer.from("pic") } : null,
    getTeam: async id =>
      id === "11111111-1111-4111-8111-111111111111"
        ? {
            id,
            name: "Night Owls",
            tag: "NOW",
            region: "EU",
            logoVersion: 0,
            maxMembers: 10,
            members: [{}, {}, {}]
          }
        : null,
    getTeamLogo: async () => null,
    getSeries: async (id, viewer) => {
      assert.equal(
        viewer,
        null,
        "a series is read as a visitor sees it, never as somebody signed in"
      );
      return id === "22222222-2222-4222-8222-222222222222"
        ? {
            series: {
              teamA: { name: "Team A" },
              teamB: { name: "Team B" },
              bestOf: 3,
              games: [{ winner: "Team A" }, { winner: "Team B" }, { winner: "Team A" }]
            }
          }
        : null;
    },
    ...overrides
  };
}

const deps = { tierList: async () => list, host: "hok-scrim-lab.com" };

test("a hero's card: its name, roles, lanes, cover art, tier and tournament win rate", async () => {
  const card = await shareCard(fakeStore(), "/heroes/devara", "en", deps);
  assert.equal(card.title, "Devara");
  assert.equal(card.kicker, "Fighter · Mage");
  assert.equal(card.sub, "Clash Lane");
  assert.equal(card.art, "https://camp.example/devara-cover.jpg");
  assert.equal(card.chip.label, "SS");
  assert.match(card.chip.text, /Clash Lane/);
  assert.match(card.chip.note, /67/);
  assert.equal(card.address, "hok-scrim-lab.com/heroes/devara");
});

test("a hero that is not on the Global roster, or no hero at all, has no card", async () => {
  assert.equal(await shareCard(fakeStore(), "/heroes/hidden", "en", deps), null);
  assert.equal(await shareCard(fakeStore(), "/heroes/nobody", "en", deps), null);
});

test("a lane's tier list shows its best heroes with their tier, the season above", async () => {
  const card = await shareCard(fakeStore(), "/tier-list/jungle", "en", deps);
  assert.match(card.title, /Jungle/);
  assert.equal(card.kicker, "Season 16");
  assert.deepEqual(
    card.heads.map(head => [head.name, head.label]),
    [["Agudo", "S"]],
    "a hero off the Global roster is left out"
  );
});

test("the whole tier list shows the best hero of each lane, its lane under its name", async () => {
  const card = await shareCard(fakeStore(), "/tier-list", "en", deps);
  assert.deepEqual(
    card.heads.map(head => [head.name, head.note]),
    [
      ["Devara", "Clash Lane"],
      ["Agudo", "Jungle"]
    ]
  );
});

test("a Flowborn is named Flowborn on a head (its form in brackets has no room there)", async () => {
  const flowborn = {
    id: "77",
    name: "Flowborn (Marksman)",
    image: "https://camp.example/f.png",
    roles: [],
    lanes: ["Jungle"]
  };
  const store = fakeStore({ readHeroes: async () => [...heroes, flowborn] });
  const lanes = [
    { lane: "Jungle", tiers: [{ label: "S", heroes: [{ heroId: "77", source: "tournaments" }] }] }
  ];
  const card = await shareCard(store, "/tier-list/jungle", "en", {
    ...deps,
    tierList: async () => ({ lanes })
  });
  assert.equal(card.heads[0].name, "Flowborn");
});

test("an item's card: its name, its price, its numbers and its own picture inlined", async () => {
  const card = await shareCard(fakeStore(), "/items/12", "en", deps);
  assert.equal(card.title, "Amble - Winter");
  assert.equal(card.kicker, "Item");
  assert.match(card.sub, /2100/);
  assert.deepEqual(card.lines, ["+80 Physical Attack"]);
  assert.equal(card.piece, `data:image/webp;base64,${Buffer.from("pic").toString("base64")}`);
});

test("a piece nobody entered has no card", async () => {
  assert.equal(await shareCard(fakeStore(), "/items/999", "en", deps), null);
});

test("a team's card: its name, tag, region and size; initials when it has no logo", async () => {
  const card = await shareCard(
    fakeStore(),
    "/teams/11111111-1111-4111-8111-111111111111",
    "en",
    deps
  );
  assert.equal(card.title, "Night Owls");
  assert.equal(card.kicker, "Team · EU", "the tag is on the emblem, not said twice");
  assert.equal(card.emblem.initials, "NOW");
  assert.equal(
    await shareCard(fakeStore(), "/teams/33333333-3333-4333-8333-333333333333", "en", deps),
    null
  );
});

test("a series a visitor can see shows both teams and the score; one a visitor cannot see has no card", async () => {
  const card = await shareCard(
    fakeStore(),
    "/scrims/22222222-2222-4222-8222-222222222222",
    "en",
    deps
  );
  assert.equal(card.title, "2 – 1");
  assert.match(card.sub, /Team A vs Team B/);
  assert.ok("art" in card, "the series is drawn over the art of the hero of the day");
  assert.equal(
    await shareCard(fakeStore(), "/scrims/44444444-4444-4444-8444-444444444444", "en", deps),
    null
  );
});

test("any other page: the short form of its own title, its description, the art of the hero of the day", async () => {
  const card = await shareCard(fakeStore(), "/scrims", "en", { ...deps, day: 1 });
  assert.equal(card.title, "HOK Draft Simulator");
  assert.match(card.sub, /Global Ban & Pick/);
  assert.equal(
    card.art,
    "https://camp.example/devara-cover.jpg",
    "day 1 of a roster of two: the second hero"
  );
});

test("an unknown address has no card", async () => {
  assert.equal(await shareCard(fakeStore(), "/this/does/not/exist", "en", deps), null);
});

test("a card is in the language of the link, turned around for a right-to-left one", async () => {
  const card = await shareCard(fakeStore(), "/ar/heroes/devara", "ar", deps);
  assert.equal(card.lang, "ar");
  assert.equal(card.dir, "rtl");
  assert.equal(card.address, "hok-scrim-lab.com/ar/heroes/devara");
});
