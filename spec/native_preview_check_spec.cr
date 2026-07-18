require "./spec_helper"
require "../src/picpack/preview_compressor"

describe PicPack::PreviewCompressor do
  test "compresses a PNG into a JPEG preview" do
    result = JSON.parse(PicPack::PreviewCompressor.compress_jpeg_preview_json(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p94AAAAASUVORK5CYII=",
      82
    ))
    preview = result["preview"]

    assert result["ok"].as_bool
    assert preview["mimeType"].as_s == "image/jpeg"
    assert preview["base64"].as_s.size > 0
    assert preview["bytes"].as_i > 0
  end
end
