"""How assets/models/*.onnx were made. Only needed to rebuild them; the app and its build don't run this.

  widen.onnx  MI-GAN (MIT)         github.com/Sanster/models  release "migan"     migan_traced.pt
  hd.onnx     Real-ESRGAN (BSD-3)  github.com/xinntao/Real-ESRGAN  v0.2.5.0  realesr-general-x4v3.pth and realesr-general-wdn-x4v3.pth

Needs torch 2.9 and onnx. Run it beside the three files, then store the weights at half precision with shrink() from get-model.mjs.
"""
import torch
from torch import nn


class Compact(nn.Module):
    def __init__(self, nf=64, layers=32, up=4):
        super().__init__()
        body = [nn.Conv2d(3, nf, 3, 1, 1), nn.PReLU(nf)]
        for _ in range(layers):
            body += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(nf)]
        self.body = nn.ModuleList(body + [nn.Conv2d(nf, 3 * up * up, 3, 1, 1)])
        self.shuffle, self.up = nn.PixelShuffle(up), up

    def forward(self, x):
        y = x
        for layer in self.body:
            y = layer(y)
        return self.shuffle(y) + nn.functional.interpolate(x, scale_factor=self.up, mode="nearest")


def save(model, example, name, axes=None):
    torch.onnx.export(model, example, name, input_names=["x"], output_names=["y"], dynamic_axes=axes, opset_version=17, dynamo=False)


sharp, soft = (torch.load(f"realesr-general{v}-x4v3.pth", map_location="cpu")["params"] for v in ("", "-wdn"))
hd = Compact()
hd.load_state_dict({k: (sharp[k] + soft[k]) / 2 for k in sharp})  # halfway between keeping grain and removing it
save(hd.eval(), torch.rand(1, 3, 64, 80), "hd.onnx", {"x": {2: "h", 3: "w"}, "y": {2: "H", 3: "W"}})
save(torch.jit.load("migan_traced.pt", map_location="cpu").eval(), torch.rand(1, 4, 512, 512), "widen.onnx")
