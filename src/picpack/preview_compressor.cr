require "base64"
require "json"
require "./native_vips"

module PicPack
  module PreviewCompressor
    MIME_TYPE = "image/jpeg"

    def self.compress_jpeg_preview_json(source_base64 : String, quality : Int32) : String
      source_bytes = Base64.decode(source_base64)
      source_image = NativeVips.load_image(source_bytes)
      jpeg_image, owned_images = NativeVips.prepare_for_jpeg(source_image)
      preview_bytes = NativeVips.save_jpeg(jpeg_image, clamp_quality(quality))

      JSON.build do |json|
        json.object do
          json.field "ok", true
          json.field "preview" do
            json.object do
              json.field "mimeType", MIME_TYPE
              json.field "base64", Base64.strict_encode(preview_bytes)
              json.field "bytes", preview_bytes.size
              json.field "width", NativeVips.width(jpeg_image)
              json.field "height", NativeVips.height(jpeg_image)
            end
          end
        end
      end
    ensure
      NativeVips.release_all(owned_images) unless owned_images.nil?
      NativeVips.release(source_image) unless source_image.nil?
    end

    def self.error_json(error : Exception) : String
      JSON.build do |json|
        json.object do
          json.field "ok", false
          json.field "error", error.message || "Could not create compressed preview."
        end
      end
    end

    private def self.clamp_quality(quality : Int32) : Int32
      quality.clamp(1, 100)
    end
  end
end
