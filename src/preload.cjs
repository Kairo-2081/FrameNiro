const { contextBridge, ipcRenderer: ipc } = require("electron");
const call = (name) => (...a) => ipc.invoke(name, ...a), on = (name) => (f) => ipc.on(name, (_e, ...a) => f(...a));
contextBridge.exposeInMainWorld("niro", {
  state: call("state"), settings: call("settings"), model: call("model"), imagine: call("imagine"), painter: call("painter"), painterFetch: call("painter-fetch"), painterStop: call("painter-stop"), painterRemove: call("painter-remove"), paint: call("paint"), alter: call("alter"), felt: call("felt"), paintStop: call("paint-stop"), sides: call("sides"), onPainter: on("painter"), onPainting: on("painting"), shown: call("shown"), painted: call("painted"), save: call("save"), look: call("look"), remove: call("remove"), pick: call("pick"),
  lockPicture: call("lock-picture"), lockSettings: call("lock-settings"), report: call("report"), replaceInfo: call("replace-info"), replace: call("replace"), lockKey: call("lock-key"), leaving: call("leaving"), display: call("display"), idleNow: call("idle-now"), idleEnd: call("idle-end"), lift: call("lift"),
  board: call("board"), task: call("task"), due: call("due"), media: call("media"), contact: call("contact"), app: call("app"), addApp: call("add-app"), focus: call("focus"), boost: call("boost"), photo: call("photo"), photos: call("photos"), editing: call("editing"), allowNotes: call("allow-notes"), retryFeeds: call("retry-feeds"), onFeed: on("feed"), onTap: on("tap"),
  onState: on("state"), onPoint: on("point"), onSleep: on("sleep"), onRun: on("run"), onFloor: on("floor"), onLift: on("lift"),
});
