const { contextBridge, ipcRenderer: ipc } = require("electron");
const call = (name) => (...a) => ipc.invoke(name, ...a), on = (name) => (f) => ipc.on(name, (_e, ...a) => f(...a));
contextBridge.exposeInMainWorld("niro", {
  state: call("state"), settings: call("settings"), cutout: call("cutout"), save: call("save"), look: call("look"), remove: call("remove"), pick: call("pick"),
  lockPicture: call("lock-picture"), display: call("display"), idleNow: call("idle-now"), idleEnd: call("idle-end"), lift: call("lift"),
  onState: on("state"), onPoint: on("point"), onSleep: on("sleep"), onFloor: on("floor"), onLift: on("lift"),
});
