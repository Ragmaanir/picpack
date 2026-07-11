import { assert, suite, test } from "microtest.ts"
import { App, appName } from "../src/app"

suite("PicPack frontend", () => {
  test("has an app name", () => {
    assert.equal(appName, "PicPack")
  })

  test("exports a Mithril class component", () => {
    const app = new App()

    assert.equal(typeof app.view, "function")
  })
})
