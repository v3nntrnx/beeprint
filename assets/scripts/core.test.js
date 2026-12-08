import test from "node:test";
import assert from "node:assert/strict";
import { consumeGoalMaterials, goalProgress, makePlan, percentComplete, remaining, sliderState, totalCraftingMinutes } from "./core.js";

const data = {
  items: { swirled_waxes: {}, hard_waxes: {}, soft_waxes: {} },
  recipes: {
    swirled_waxes: { hard_waxes: 3, soft_waxes: 9 },
  },
  goals: {
    planter: { cost: { swirled_waxes: 2 } },
  },
  order: ["swirled_waxes"],
  rawItems: ["hard_waxes", "soft_waxes"],
};

test("gather-only recipes stop expanding ingredients and contribute no Blender time", () => {
  const gatherOnly = new Set(["swirled_waxes"]);
  const plan = makePlan(data, {}, ["planter"], { gatherOnly });

  assert.equal(plan.demand.swirled_waxes, 2);
  assert.equal(plan.demand.hard_waxes, undefined);
  assert.equal(plan.demand.soft_waxes, undefined);
  assert.equal(plan.craft.swirled_waxes, 0);
  assert.equal(remaining(data, plan, {}, "swirled_waxes"), 2);
  assert.equal(totalCraftingMinutes(data, plan), 0);
});

test("gather-only recipe inventory contributes to goal progress", () => {
  const gatherOnly = new Set(["swirled_waxes"]);
  const basePlan = makePlan(data, {}, ["planter"], { gatherOnly });

  assert.equal(goalProgress(data, { swirled_waxes: 1 }, "planter", basePlan, { gatherOnly }), 50);
});

test("normal recipe planning and Blender time remain unchanged", () => {
  const plan = makePlan(data, {}, ["planter"]);

  assert.equal(plan.craft.swirled_waxes, 2);
  assert.equal(plan.demand.hard_waxes, 6);
  assert.equal(plan.demand.soft_waxes, 18);
  assert.equal(totalCraftingMinutes(data, plan), 10);
});

test("purchasing a ready goal consumes available intermediates and required raw ingredients", () => {
  const inventory = { swirled_waxes: 1, hard_waxes: 3, soft_waxes: 9 };
  const result = consumeGoalMaterials(data, inventory, "planter");

  assert.deepEqual(result, { swirled_waxes: 0, hard_waxes: 0, soft_waxes: 0 });
  assert.deepEqual(inventory, { swirled_waxes: 1, hard_waxes: 3, soft_waxes: 9 });
});

test("purchasing a goal requires all gather materials and respects gather-only recipes", () => {
  assert.equal(consumeGoalMaterials(data, { hard_waxes: 5, soft_waxes: 18 }, "planter"), null);

  const gatherOnly = new Set(["swirled_waxes"]);
  const notReady = consumeGoalMaterials(data, { swirled_waxes: 1 }, "planter", { gatherOnly });
  const ready = consumeGoalMaterials(data, { swirled_waxes: 2, hard_waxes: 20 }, "planter", { gatherOnly });

  assert.equal(notReady, null);
  assert.deepEqual(ready, { swirled_waxes: 0, hard_waxes: 20 });
});

test("sliderState aligns thumb value with progress bar when intermediates cover demand", () => {
  const basePlan = makePlan(data, {}, ["planter"]);
  const partialPlan = makePlan(data, { swirled_waxes: 1 }, ["planter"]);
  const pct = percentComplete(basePlan.demand, data, partialPlan, {}, "soft_waxes");
  const state = sliderState(basePlan.demand.soft_waxes, partialPlan.demand.soft_waxes, 0);

  assert.equal(state.covered, 9);
  assert.equal(state.value, 9);
  assert.equal(state.max, 18);
  assert.equal(state.pct, pct);
  assert.equal((state.value / state.max) * 100, state.pct);

  const withOwn = sliderState(basePlan.demand.soft_waxes, partialPlan.demand.soft_waxes, 3);
  const pctWithOwn = percentComplete(basePlan.demand, data, partialPlan, { soft_waxes: 3 }, "soft_waxes");
  assert.equal(withOwn.value, 12);
  assert.ok(Math.abs(withOwn.pct - pctWithOwn) < 1e-12);
  assert.equal((withOwn.value / withOwn.max) * 100, withOwn.pct);
});

test("purchasing a goal requires but does not consume quests, badges, or cog amulets", () => {
  const milestoneData = {
    items: {
      honey: {},
      cadet_badges: {},
      bucko_quests: {},
      diamond_cog_amulets: {},
      red_drives: {},
    },
    recipes: {},
    goals: {
      sprinkler: { cost: { honey: 100, cadet_badges: 10 } },
      tide_popper: { cost: { honey: 100, bucko_quests: 250 } },
      digital_bee: { cost: { red_drives: 5, diamond_cog_amulets: 1 } },
    },
    order: [],
    rawItems: ["honey", "cadet_badges", "bucko_quests", "diamond_cog_amulets", "red_drives"],
  };

  assert.equal(consumeGoalMaterials(milestoneData, { honey: 100, cadet_badges: 9 }, "sprinkler"), null);
  assert.deepEqual(
    consumeGoalMaterials(milestoneData, { honey: 150, cadet_badges: 10 }, "sprinkler"),
    { honey: 50, cadet_badges: 10 },
  );
  assert.deepEqual(
    consumeGoalMaterials(milestoneData, { honey: 100, bucko_quests: 250 }, "tide_popper"),
    { honey: 0, bucko_quests: 250 },
  );
  assert.deepEqual(
    consumeGoalMaterials(milestoneData, { red_drives: 5, diamond_cog_amulets: 1 }, "digital_bee"),
    { red_drives: 0, diamond_cog_amulets: 1 },
  );
});
