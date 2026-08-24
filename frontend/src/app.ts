import m from "mithril"
import {
  compressImageForPreview,
  defaultQuality,
  formatFileSize,
  isPreviewableImage,
  previewDataUrl,
  qualityLabel,
  sizeChangeLabel,
} from "./poc_image_preview"

export const appName = "PicPack"

type ImageItem = {
  compressionJob: number
  compressing: boolean
  error: string | null
  file: File
  id: number
  previewBytes: number | null
  previewQuality: number | null
  previewUrl: string | null
  quality: number
  sourceUrl: string
}

type CompressionTimer = {
  handle: number
  imageId: number
}

export class App implements m.ClassComponent {
  private dragActive = false
  private dropError: string | null = null
  private images: ImageItem[] = []
  private nextImageId = 1
  private selectedImageId: number | null = null
  private compressionTimer: CompressionTimer | null = null

  onremove(): void {
    this.clearCompressionTimer()

    for (const image of this.images) {
      URL.revokeObjectURL(image.sourceUrl)
    }
  }

  view(): m.Children {
    return m("main", {
      class: this.dragActive ? "picpack-app is-dragging" : "picpack-app",
      ondragenter: (event: DragEvent) => this.handleDragEnter(event),
      ondragover: (event: DragEvent) => this.handleDragOver(event),
      ondragleave: (event: DragEvent) => this.handleDragLeave(event),
      ondrop: (event: DragEvent) => this.handleDrop(event),
    }, [
      this.viewToolbar(),
      m("section", { class: "workspace" }, [
        this.viewImageList(),
        this.viewDetails(),
      ]),
    ])
  }

  private viewToolbar(): m.Children {
    const selected = this.selectedImage()
    const quality = selected?.quality ?? defaultQuality

    return m("header", { class: "toolbar" }, [
      m("div", { class: "brand" }, [
        m("strong", appName),
        selected === null ? null : m("span", { class: "file-name" }, selected.file.name),
      ]),
      m("label", { class: "quality-control" }, [
        m("span", "Quality"),
        m("input", {
          disabled: selected === null,
          type: "range",
          min: "1",
          max: "100",
          value: String(quality),
          oninput: (event: Event) => this.handleQualityInput(event),
        }),
        m("output", qualityLabel(quality)),
      ]),
    ])
  }

  private viewImageList(): m.Children {
    return m("aside", { class: "image-list" }, [
      m("header", { class: "image-list-header" }, [
        m("h2", "Images"),
        m("span", this.images.length === 0 ? "" : String(this.images.length)),
      ]),
      this.images.length === 0
        ? m("div", { class: "list-empty-state" }, this.dropError ?? "Drop images")
        : m("div", { class: "image-list-items" }, this.images.map((image) => this.viewImageListItem(image))),
    ])
  }

  private viewImageListItem(image: ImageItem): m.Children {
    const selected = image.id === this.selectedImageId

    return m("button", {
      class: selected ? "image-list-item is-selected" : "image-list-item",
      type: "button",
      onclick: () => this.selectImage(image.id),
    }, [
      m("img", { src: image.sourceUrl, alt: "" }),
      m("span", { class: "image-list-item-text" }, [
        m("span", { class: "image-list-item-name" }, image.file.name),
        m("span", { class: "image-list-item-meta" }, [
          formatFileSize(image.file.size),
          " | ",
          qualityLabel(image.quality),
        ]),
      ]),
    ])
  }

  private viewDetails(): m.Children {
    const selected = this.selectedImage()

    return m("section", { class: "detail" }, [
      this.viewSourcePane(selected),
      this.viewPreviewPane(selected),
    ])
  }

  private viewSourcePane(image: ImageItem | null): m.Children {
    return m("article", { class: image === null ? "pane source" : "pane source has-image" }, [
      m("h2", "Original"),
      m("div", { class: "image-frame" }, [
        image === null
          ? m("div", { class: "empty-state" }, "Select an image")
          : m("img", { src: image.sourceUrl, alt: "Original image preview" }),
      ]),
      m("footer", { class: "meta" }, image === null ? "" : formatFileSize(image.file.size)),
    ])
  }

  private viewPreviewPane(image: ImageItem | null): m.Children {
    return m("article", { class: image === null || image.previewUrl === null ? "pane preview" : "pane preview has-image" }, [
      m("h2", "Compressed"),
      m("div", { class: "image-frame" }, [
        image?.previewUrl === null || image === null
          ? m("div", { class: "empty-state" }, image === null ? "Preview" : "Preparing preview")
          : m("img", { src: image.previewUrl, alt: "Compressed image preview" }),
        image?.compressing === true ? this.viewLoadingDots() : null,
        image?.error === null || image === null ? null : m("div", { class: "error" }, image.error),
      ]),
      m("footer", { class: "meta" }, this.previewMeta(image)),
    ])
  }

  private viewLoadingDots(): m.Children {
    return m("div", { class: "loading-overlay", "aria-label": "Compressing preview" }, [
      m("div", { class: "loading-dots", "aria-hidden": "true" }, [
        m("span"),
        m("span"),
        m("span"),
      ]),
    ])
  }

  private previewMeta(image: ImageItem | null): string {
    if (image === null || image.previewBytes === null) {
      return ""
    }

    return [
      formatFileSize(image.previewBytes),
      sizeChangeLabel(image.file.size, image.previewBytes),
      `quality ${qualityLabel(image.quality)}`,
    ].join(" | ")
  }

  private handleDragEnter(event: DragEvent): void {
    event.preventDefault()
    this.dragActive = true
  }

  private handleDragOver(event: DragEvent): void {
    event.preventDefault()

    if (event.dataTransfer !== null) {
      event.dataTransfer.dropEffect = "copy"
    }
  }

  private handleDragLeave(event: DragEvent): void {
    if (event.currentTarget === event.target) {
      this.dragActive = false
    }
  }

  private handleDrop(event: DragEvent): void {
    event.preventDefault()
    this.dragActive = false

    const transfer = event.dataTransfer

    if (transfer === null) {
      return
    }

    const files = Array.from(transfer.files).filter(isPreviewableImage)

    if (files.length === 0) {
      this.dropError = "Drop image files."
      return
    }

    const images = files.map((file) => this.createImageItem(file))
    this.images.push(...images)
    this.dropError = null
    this.selectImage(images[0].id)
  }

  private handleQualityInput(event: Event): void {
    const image = this.selectedImage()

    if (image === null) {
      return
    }

    const input = event.currentTarget as HTMLInputElement
    image.quality = Number(input.value)
    image.previewBytes = null
    image.previewQuality = null

    this.scheduleCompression(image)
  }

  private selectImage(imageId: number): void {
    const image = this.findImage(imageId)

    if (image === null) {
      return
    }

    this.clearCompressionTimer()
    this.selectedImageId = image.id

    if (this.needsPreview(image)) {
      this.scheduleCompression(image)
    }
  }

  private scheduleCompression(image: ImageItem): void {
    this.clearCompressionTimer()

    image.compressing = true
    image.error = null

    const job = image.compressionJob + 1
    image.compressionJob = job

    this.compressionTimer = {
      imageId: image.id,
      handle: window.setTimeout(() => {
        this.compressionTimer = null
        void this.compressImage(image.id, job, image.quality)
      }, 180),
    }

    m.redraw()
  }

  private async compressImage(imageId: number, job: number, quality: number): Promise<void> {
    const image = this.findImage(imageId)

    if (image === null) {
      return
    }

    try {
      const preview = await compressImageForPreview(image.file, quality)
      const latestImage = this.findImage(imageId)

      if (latestImage === null || latestImage.compressionJob !== job || latestImage.quality !== quality) {
        return
      }

      latestImage.previewUrl = previewDataUrl(preview)
      latestImage.previewBytes = preview.bytes
      latestImage.previewQuality = quality
    } catch (error) {
      const latestImage = this.findImage(imageId)

      if (latestImage === null || latestImage.compressionJob !== job) {
        return
      }

      latestImage.previewUrl = null
      latestImage.previewBytes = null
      latestImage.previewQuality = null
      latestImage.error = error instanceof Error ? error.message : "Could not create compressed preview."
    } finally {
      const latestImage = this.findImage(imageId)

      if (latestImage !== null && latestImage.compressionJob === job) {
        latestImage.compressing = false
        m.redraw()
      }
    }
  }

  private createImageItem(file: File): ImageItem {
    return {
      compressionJob: 0,
      compressing: false,
      error: null,
      file,
      id: this.nextImageId++,
      previewBytes: null,
      previewQuality: null,
      previewUrl: null,
      quality: defaultQuality,
      sourceUrl: URL.createObjectURL(file),
    }
  }

  private needsPreview(image: ImageItem): boolean {
    return image.previewUrl === null || image.previewQuality !== image.quality
  }

  private selectedImage(): ImageItem | null {
    if (this.selectedImageId === null) {
      return null
    }

    return this.findImage(this.selectedImageId)
  }

  private findImage(imageId: number): ImageItem | null {
    return this.images.find((image) => image.id === imageId) ?? null
  }

  private clearCompressionTimer(): void {
    if (this.compressionTimer !== null) {
      window.clearTimeout(this.compressionTimer.handle)

      const image = this.findImage(this.compressionTimer.imageId)

      if (image !== null) {
        image.compressing = false
      }

      this.compressionTimer = null
    }
  }
}
