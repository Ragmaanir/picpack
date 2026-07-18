@[Link("vips")]
@[Link("libglib-2.0")]
@[Link("libgobject-2.0")]
lib LibPicPackVips
  type VipsImage = Void

  enum VipsInterpretation
    Srgb = 22
  end

  fun vips_init(argv0 : LibC::Char*) : LibC::Int
  fun vips_error_buffer : LibC::Char*
  fun vips_error_clear

  fun vips_image_new_from_buffer(
    buffer : Void*,
    length : LibC::SizeT,
    option_string : LibC::Char*,
    ...
  ) : VipsImage*

  fun vips_image_get_width(image : VipsImage*) : LibC::Int
  fun vips_image_get_height(image : VipsImage*) : LibC::Int
  fun vips_image_hasalpha(image : VipsImage*) : LibC::Int

  fun vips_flatten(input : VipsImage*, output : VipsImage**, ...) : LibC::Int
  fun vips_colourspace(input : VipsImage*, output : VipsImage**, space : VipsInterpretation, ...) : LibC::Int

  fun vips_jpegsave_buffer(input : VipsImage*, buffer : UInt8**, length : LibC::SizeT*, ...) : LibC::Int

  fun g_object_unref(object : Void*) : Void
  fun g_free(memory : Void*) : Void
end

module PicPack
  # POC-level libvips calls. The crystal-vips wrapper crashed on Windows during
  # buffer loading because of GLib/GObject ABI type handling, so keep this small.
  module NativeVips
    alias Image = LibPicPackVips::VipsImage*

    @@initialized = false

    def self.ensure_initialized : Nil
      return if @@initialized

      raise Error.new("Unable to initialize libvips: #{last_error}") unless LibPicPackVips.vips_init("PicPack") == 0

      @@initialized = true
    end

    def self.load_image(bytes : Bytes) : Image
      ensure_initialized

      image = LibPicPackVips.vips_image_new_from_buffer(
        bytes.to_unsafe.as(Void*),
        bytes.size,
        "",
        Pointer(Void).null
      )

      raise Error.new("Unable to load image: #{last_error}") if image.null?

      image
    end

    def self.prepare_for_jpeg(image : Image) : Tuple(Image, Array(Image))
      owned = [] of Image
      current = image

      begin
        if LibPicPackVips.vips_image_hasalpha(current) != 0
          raise Error.new("Unable to flatten image: #{last_error}") unless LibPicPackVips.vips_flatten(
            current,
            out flattened,
            Pointer(Void).null
          ) == 0

          owned << flattened
          current = flattened
        end

        raise Error.new("Unable to convert image to sRGB: #{last_error}") unless LibPicPackVips.vips_colourspace(
          current,
          out srgb,
          LibPicPackVips::VipsInterpretation::Srgb,
          Pointer(Void).null
        ) == 0

        owned << srgb
        {srgb, owned}
      rescue error
        release_all(owned)
        raise error
      end
    end

    def self.save_jpeg(image : Image, quality : Int32) : Bytes
      output = Pointer(UInt8*).malloc(1).not_nil!
      output.value = Pointer(UInt8).new(0_u64)
      length = uninitialized LibC::SizeT

      result = LibPicPackVips.vips_jpegsave_buffer(
        image,
        output,
        pointerof(length),
        "Q",
        quality,
        "strip",
        1,
        Pointer(Void).null
      )

      raise Error.new("Unable to create JPEG preview: #{last_error}") unless result == 0
      raise Error.new("Unable to create JPEG preview: empty output buffer") if output.value.null?

      output_buffer = output.value
      bytes = Bytes.new(length.to_i)
      bytes.copy_from(output_buffer, length.to_i)
      bytes
    ensure
      unless output.nil?
        output_buffer = output.not_nil!.value
        LibPicPackVips.g_free(output_buffer.as(Void*)) unless output_buffer.null?
      end
    end

    def self.width(image : Image) : Int32
      LibPicPackVips.vips_image_get_width(image).to_i32
    end

    def self.height(image : Image) : Int32
      LibPicPackVips.vips_image_get_height(image).to_i32
    end

    def self.release(image : Image) : Nil
      LibPicPackVips.g_object_unref(image.as(Void*)) unless image.null?
    end

    def self.release_all(images : Array(Image)) : Nil
      images.reverse_each { |image| release(image) }
    end

    private def self.last_error : String
      message = String.new(LibPicPackVips.vips_error_buffer || Bytes.empty)
      LibPicPackVips.vips_error_clear
      message.empty? ? "unknown libvips error" : message
    end

    class Error < Exception
    end
  end
end
