import { assert, suite, test } from "microtest.ts"
import { appName } from "../src/main"

suite("PicPack frontend", () => {
  test("has an app name", () => {
    assert.equal(appName, "PicPack")
  })
})
