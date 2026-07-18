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

export class App implements m.ClassComponent {
  private dragActive = false
  private sourceFile: File | null = null
  private sourceUrl: string | null = null
  private previewUrl: string | null = null
  private previewBytes: number | null = null
  private quality = defaultQuality
  private compressionJob = 0
  private compressionTimer: number | null = null
  private compressing = false
  private error: string | null = null

  onremove(): void {
    this.clearCompressionTimer()
    this.revokeSourceUrl()
    this.clearPreviewUrl()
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
        this.viewSourcePane(),
        this.viewPreviewPane(),
      ]),
    ])
  }

  private viewToolbar(): m.Children {
    return m("header", { class: "toolbar" }, [
      m("div", { class: "brand" }, [
        m("strong", appName),
        this.sourceFile === null ? null : m("span", { class: "file-name" }, this.sourceFile.name),
      ]),
      m("label", { class: "quality-control" }, [
        m("span", "Quality"),
        m("input", {
          type: "range",
          min: "1",
          max: "100",
          value: String(this.quality),
          oninput: (event: Event) => this.handleQualityInput(event),
        }),
        m("output", qualityLabel(this.quality)),
      ]),
    ])
  }

  private viewSourcePane(): m.Children {
    return m("article", { class: this.sourceUrl === null ? "pane source" : "pane source has-image" }, [
      m("h2", "Original"),
      m("div", { class: "image-frame" }, [
        this.sourceUrl === null
          ? m("div", { class: "empty-state" }, "Drop an image")
          : m("img", { src: this.sourceUrl, alt: "Original image preview" }),
      ]),
      m("footer", { class: "meta" }, this.sourceFile === null ? "" : formatFileSize(this.sourceFile.size)),
    ])
  }

  private viewPreviewPane(): m.Children {
    return m("article", { class: this.previewUrl === null ? "pane preview" : "pane preview has-image" }, [
      m("h2", "Compressed"),
      m("div", { class: "image-frame" }, [
        this.previewUrl === null
          ? m("div", { class: "empty-state" }, this.sourceFile === null ? "Preview" : "Preparing preview")
          : m("img", { src: this.previewUrl, alt: "Compressed image preview" }),
        this.compressing ? this.viewLoadingDots() : null,
        this.error === null ? null : m("div", { class: "error" }, this.error),
      ]),
      m("footer", { class: "meta" }, this.previewMeta()),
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

  private previewMeta(): string {
    if (this.sourceFile === null || this.previewBytes === null) {
      return ""
    }

    return [
      formatFileSize(this.previewBytes),
      sizeChangeLabel(this.sourceFile.size, this.previewBytes),
      `quality ${qualityLabel(this.quality)}`,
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

    const image = Array.from(transfer.files).find(isPreviewableImage) ?? null

    if (image === null) {
      this.error = "Drop a browser-previewable image."
      return
    }

    this.setSourceFile(image)
  }

  private handleQualityInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement
    this.quality = Number(input.value)

    if (this.sourceFile !== null) {
      this.scheduleCompression()
    }
  }

  private setSourceFile(file: File): void {
    this.clearCompressionTimer()
    this.revokeSourceUrl()
    this.clearPreviewUrl()

    this.sourceFile = file
    this.sourceUrl = URL.createObjectURL(file)
    this.previewBytes = null
    this.error = null

    this.scheduleCompression()
  }

  private scheduleCompression(): void {
    this.clearCompressionTimer()
    this.compressing = true
    this.error = null

    const job = this.compressionJob + 1
    this.compressionJob = job

    this.compressionTimer = window.setTimeout(() => {
      this.compressionTimer = null
      void this.compressSelectedImage(job)
    }, 180)

    m.redraw()
  }

  private async compressSelectedImage(job: number): Promise<void> {
    const file = this.sourceFile

    if (file === null) {
      return
    }

    try {
      const preview = await compressImageForPreview(file, this.quality)

      if (job !== this.compressionJob) {
        return
      }

      this.clearPreviewUrl()
      this.previewUrl = previewDataUrl(preview)
      this.previewBytes = preview.bytes
    } catch (error) {
      if (job !== this.compressionJob) {
        return
      }

      this.clearPreviewUrl()
      this.previewBytes = null
      this.error = error instanceof Error ? error.message : "Could not create compressed preview."
    } finally {
      if (job === this.compressionJob) {
        this.compressing = false
        m.redraw()
      }
    }
  }

  private clearCompressionTimer(): void {
    if (this.compressionTimer !== null) {
      window.clearTimeout(this.compressionTimer)
      this.compressionTimer = null
    }
  }

  private revokeSourceUrl(): void {
    if (this.sourceUrl !== null) {
      URL.revokeObjectURL(this.sourceUrl)
      this.sourceUrl = null
    }
  }

  private clearPreviewUrl(): void {
    this.previewUrl = null
  }
}
