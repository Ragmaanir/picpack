require "webview"
require "../picpack"

module PicPack
  UI_HTML_PATH = File.join("frontend", "dist", "index.html")

  def self.run : Nil
    Webview.with_window(960, 640, Webview::SizeHints::NONE, "PicPack") do |webview|
      webview.html = ui_html
      webview.run
    end
  end

  def self.ui_html : String
    path = File.expand_path(UI_HTML_PATH, Dir.current)

    unless File.file?(path)
      raise "Frontend bundle missing at #{path}. Run `npm run build` in frontend first."
    end

    File.read(path)
  end
end
