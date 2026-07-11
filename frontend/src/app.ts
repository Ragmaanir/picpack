import m from "mithril"

export const appName = "PicPack"

export class App implements m.ClassComponent {
  view(): m.Children {
    return m("main", { class: "picpack-app" }, [
      m("section", { class: "intro" }, [
        m("h1", appName),
        m("p", "Mithril is rendering inside the PicPack webview."),
      ]),
    ])
  }
}
