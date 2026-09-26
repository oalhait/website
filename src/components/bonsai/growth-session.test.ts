import { test } from "node:test";
import assert from "node:assert/strict";
import { createPlant, serializePlant } from "../../lib/plant-growth/index.ts";
import { readPlantFile } from "./growth-session.ts";

test("loads the current plant file and rejects invalid current files", async () => {
  const plant = createPlant({ seed: 31 });
  const json = serializePlant(plant);
  assert.deepEqual(
    await readPlantFile(
      { size: json.length, text: async () => json },
      () => true,
    ),
    plant,
  );
  await assert.rejects(
    readPlantFile({ size: 2, text: async () => "{}" }, () => true),
  );
  await assert.rejects(
    readPlantFile({ size: 30_000_001, text: async () => json }, () => true),
  );
});

test("a file finishing after a newer user operation cannot replace its plant or error", async () => {
  for (const json of [serializePlant(createPlant()), "{}"]) {
    let resolve!: (value: string) => void;
    const content = new Promise<string>((done) => {
      resolve = done;
    });
    let current = true;
    const pending = readPlantFile(
      { size: json.length, text: () => content },
      () => current,
    );
    current = false;
    resolve(json);
    assert.equal(await pending, null);
  }
});

test("a stale failed read cannot display an error over a newer operation", async () => {
  let reject!: (reason: Error) => void;
  const content = new Promise<string>((_, fail) => {
    reject = fail;
  });
  let current = true;
  const pending = readPlantFile(
    { size: 10, text: () => content },
    () => current,
  );
  current = false;
  reject(new Error("read failed"));
  assert.equal(await pending, null);
});
