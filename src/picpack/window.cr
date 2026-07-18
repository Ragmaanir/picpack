require "json"
require "webview"
require "../picpack"
require "./preview_compressor"

module PicPack
  UI_HTML_PATH = File.join("frontend", "dist", "index.html")

  def self.run : Nil
    Webview.with_window(960, 640, Webview::SizeHints::NONE, "PicPack") do |webview|
      bind_preview_compressor(webview)
      webview.html = ui_html
      webview.run
    end
  end

  def self.ui_html : String
    path = File.expand_path(UI_HTML_PATH, Dir.current)

    unless File.file?(path)
      raise "Frontend bundle missing at #{path}. Run `pnpm run build` in frontend first."
    end

    File.read(path)
  end

  private def self.bind_preview_compressor(webview : Webview::Webview) : Nil
    webview.bind("picpackCompressPreview", Webview::JSProc.new { |args|
      begin
        source_base64 = args[0].as_s
        quality = args[1].as_i.to_i32

        JSON.parse(PreviewCompressor.compress_jpeg_preview_json(source_base64, quality))
      rescue error
        JSON.parse(PreviewCompressor.error_json(error))
      end
    })
  end
end
