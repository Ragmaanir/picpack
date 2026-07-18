import { assert, suite, test } from "microtest.ts"
import { App, appName } from "../src/app"
import { formatFileSize, previewDataUrl, qualityLabel, sizeChangeLabel } from "../src/poc_image_preview"

suite("PicPack frontend", () => {
  test("has an app name", () => {
    assert.equal(appName, "PicPack")
  })

  test("exports a Mithril class component", () => {
    const app = new App()

    assert.equal(typeof app.view, "function")
  })

  test("formats preview controls", () => {
    assert.equal(qualityLabel(82), "82%")
    assert.equal(formatFileSize(1536), "1.5 KB")
    assert.equal(sizeChangeLabel(1000, 250), "75% smaller")
    assert.equal(previewDataUrl({
      base64: "aGk=",
      bytes: 2,
      height: 1,
      mimeType: "image/jpeg",
      width: 1,
    }), "data:image/jpeg;base64,aGk=")
  })
})
