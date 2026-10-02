import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { locales, resolveLocale } from "../src/i18n/config";
import { createTranslator } from "../src/i18n/translator";
import { ApiClientError } from "../src/services/api-client";
import { errorMessage, errorMessages } from "../src/i18n/errors";
import { fatalMessages } from "../src/i18n/fatal-messages";
import { enumMessages } from "../src/i18n/labels";
const catalogs = Object.fromEntries(locales.map(locale => [locale, JSON.parse(readFileSync(`src/i18n/messages/${locale}.json`, "utf8")) as Record<string,string>]));
const english = catalogs.en!;
test("every locale has complete messages and matching interpolation parameters", () => {
  const parameters = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
  for (const locale of locales) {
    const messages = catalogs[locale]!;
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(english).sort(), locale);
    for (const [key, value] of Object.entries(messages)) {
      assert.ok(value.trim(), `${locale}: ${key}`);
      assert.deepEqual(parameters(value), parameters(key), `${locale}: ${key}`);
    }
  }
});
test("invalid and prototype-like locale values fall back safely", () => {
  for (const value of [null, undefined, "constructor", "__proto__", "YO", "fr", "../../secrets"]) assert.equal(resolveLocale(value), "en");
  for (const locale of locales) assert.equal(resolveLocale(locale), locale);
});
test("translation interpolation preserves supplied values without recursive substitution", () => {
  const t = createTranslator({ "Hello {name}": "Bawo {name}" });
  assert.equal(t("Hello {name}", { name: "<script>{name}$&" }), "Bawo <script>{name}$&");
  assert.equal(t("constructor"), "constructor");
  assert.equal(t("Untranslated fallback"), "Untranslated fallback");
  assert.notEqual(createTranslator(catalogs.yo!)("Report an incident"), "Report an incident");
});
test("all literal translation calls and enum labels are catalogued", () => {
  const missing: string[] = [];
  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.tsx?$/.test(path)) {
        const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, path.endsWith("tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
        function visit(node: ts.Node) {
          if (ts.isCallExpression(node) && node.expression.getText(source) === "t" && node.arguments[0] && ts.isStringLiteral(node.arguments[0]) && !Object.hasOwn(english, node.arguments[0].text)) missing.push(`${path}: ${node.arguments[0].text}`);
          ts.forEachChild(node, visit);
        }
        visit(source);
      }
    }
  }
  walk("src");
  for (const label of [...Object.values(enumMessages), ...Object.values(errorMessages)]) if (!Object.hasOwn(english, label)) missing.push(label);
  assert.deepEqual(missing, []);
});

test("fatal error messages match each full catalogue", () => {
  for (const locale of locales) for (const [key, value] of Object.entries(fatalMessages[locale])) assert.equal(value, catalogs[locale]![key]);
});

test("unknown API error codes cannot resolve prototype properties or expose raw diagnostics", () => {
  const t = createTranslator(catalogs.yo!);
  for (const code of ["constructor", "__proto__", "NEW_SERVER_ERROR"]) {
    assert.equal(errorMessage(new ApiClientError(500, { code, message: "private diagnostic" }), t), t("The action failed."));
  }
});
