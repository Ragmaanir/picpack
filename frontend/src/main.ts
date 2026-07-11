import m from "mithril"
import { App } from "./app"

const root = document.getElementById("app")

if (root !== null) {
  m.mount(root, App)
}
