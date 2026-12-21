import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CONTENT_TYPES,
  contentSchemas,
  isContentType,
  toBoolean,
  toStringList,
} from "../lib/validations/content.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

describe("[CONTENT] Company content validation", () => {
  test("team member payload accepts valid values and rejects empty name", () => {
    assert.equal(
      contentSchemas.team_members.safeParse({ name: "A. Person", role: "Founder", is_published: "true" }).success,
      true,
    );
    assert.equal(contentSchemas.team_members.safeParse({ name: "", role: "Founder" }).success, false);
    assert.equal(contentSchemas.team_members.safeParse({ name: "A", role: "Founder", display_order: -1 }).success, false);
  });

  test("testimonial payload requires author and quote", () => {
    const valid = { author: "Customer", quote: "Clear and helpful." };
    assert.equal(contentSchemas.testimonials.safeParse(valid).success, true);
    assert.equal(contentSchemas.testimonials.safeParse({ ...valid, quote: "" }).success, false);
  });

  test("company timeline payload validates year, title and description", () => {
    assert.equal(
      contentSchemas.company_timeline.safeParse({ year: "1994", title: "Chapter", description: "Milestone text" }).success,
      true,
    );
    assert.equal(contentSchemas.company_timeline.safeParse({ year: "1994", title: "" }).success, false);
  });

  test("construction service rejects bad slug and unknown service type", () => {
    const valid = {
      title: "Turnkey build",
      slug: "turnkey-build",
      service_type: "TURNKEY_CONSTRUCTION",
      description: "End-to-end construction.",
    };
    assert.equal(contentSchemas.construction_services.safeParse(valid).success, true);
    assert.equal(contentSchemas.construction_services.safeParse({ ...valid, slug: "Bad Slug" }).success, false);
    assert.equal(
      contentSchemas.construction_services.safeParse({ ...valid, service_type: "UNKNOWN" }).success,
      false,
    );
  });

  test("content type helpers reject unknown tables", () => {
    for (const type of CONTENT_TYPES) assert.equal(isContentType(type), true);
    assert.equal(isContentType("profiles"), false);
    assert.equal(isContentType("projects"), false);
    assert.equal(isContentType(null), false);
  });

  test("payload helper conversions are guarded", () => {
    assert.equal(toBoolean("true"), true);
    assert.equal(toBoolean("false"), false);
    assert.equal(toBoolean("other", false), false);
    assert.deepEqual(toStringList("A, B\nC"), ["A", "B", "C"]);
    assert.deepEqual(toStringList(["A", " B "]), ["A", "B"]);
    assert.equal(toStringList(42), undefined);
  });
});

describe("[CONTENT] Admin content API and UI wiring", () => {
  const route = readFileSync(join(ROOT, "app/api/admin/content/route.ts"), "utf-8");
  const manager = readFileSync(join(ROOT, "components/admin/content-manager.tsx"), "utf-8");

  test("every content API method requires an administrator check", () => {
    const methods = route.split("export async function ").slice(1);
    assert.equal(methods.length, 3, "GET, POST and DELETE handlers must exist");
    assert.match(route, /status: 401/);
    for (const method of methods) {
      assert.match(method, /getAdminUser\(\)/);
      assert.match(method, /if \(!admin\.isAdmin\) return unauthorized\(\);/);
    }
  });

  test("content API only touches allowed content tables", () => {
    assert.ok(route.includes("CONTENT_TYPES"));
    assert.ok(!route.includes('from("profiles")'));
    assert.ok(!route.includes('from("enquiries")'));
    assert.ok(route.includes("revalidateTag(\"public-content\""));
  });

  test("admin content screen supports create, edit, delete and all four content types", () => {
    for (const field of ["team_members", "testimonials", "company_timeline", "construction_services"]) {
      assert.ok(manager.includes(field), `missing content type ${field}`);
    }
    assert.match(manager, /method: "DELETE"/);
    assert.match(manager, /"Create record"/);
    assert.match(manager, /"Update record"/);
  });
});
