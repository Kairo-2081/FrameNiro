# Third-party parts

| Part | Used for | Licence |
| --- | --- | --- |
| [IS-Net / DIS](https://github.com/xuebinqin/DIS), ONNX file from [rembg](https://github.com/danielgatis/rembg) | Cutting out the subject | Apache 2.0 |
| [MI-GAN](https://github.com/Picsart-AI-Research/MI-GAN), traced file from [Sanster/models](https://github.com/Sanster/models) | Filling in beyond a photo's edges | MIT, in [assets/models/LICENSES.txt](./assets/models/LICENSES.txt) |
| [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) | Making photos HD | BSD 3-Clause, in the same file |
| [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), 8-bit file from [@clay-design-system/embeddings](https://www.npmjs.com/package/@clay-design-system/embeddings) | Reading wallpaper descriptions | Apache 2.0, Copyright the Sentence-Transformers authors and Microsoft |
| [stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp), with ggml, libwebp, libwebm and BoringSSL | Running the picture model | MIT and others, in the `model/paint` folder beside the program |
| [DreamShaper 8 LCM](https://huggingface.co/Lykon/dreamshaper-8-lcm), downloaded by the person using the app | Drawing pictures and the sides of photos | [CreativeML OpenRAIL-M](https://huggingface.co/spaces/CompVis/stable-diffusion-license). Its use restrictions, such as no harm to minors and no harassment, apply to everyone who uses it |
| [FLUX.2 klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) and its [small decoder](https://huggingface.co/black-forest-labs/FLUX.2-small-decoder), 4-bit file from [leejet](https://huggingface.co/leejet/FLUX.2-klein-4B-GGUF), downloaded by the person using the app | Drawing pictures at Best quality | Apache 2.0 |
| [Qwen3 4B](https://huggingface.co/Qwen/Qwen3-4B), 4-bit file from [Unsloth](https://huggingface.co/unsloth/Qwen3-4B-GGUF), downloaded with it | Reading descriptions at Best quality | Apache 2.0 |
| [TAESD](https://huggingface.co/madebyollin/taesd), downloaded with it | The last step of drawing | MIT |
| [vit-base-nsfw-detector](https://huggingface.co/AdamCodd/vit-base-nsfw-detector), downloaded with it | Spotting unsuitable pictures | Apache 2.0 |
| [libheif](https://github.com/strukturag/libheif) with libde265, built by [libheif-js](https://github.com/catdad-experiments/libheif-js) 1.23.7 | Opening iPhone HEIC photos | LGPL 3.0, in [assets/heic/LICENSE](./assets/heic/LICENSE). It is a separate, unchanged file, so it can be swapped for another build |
| [ONNX Runtime](https://github.com/microsoft/onnxruntime) | Running the model | MIT |
| [Electron](https://github.com/electron/electron) | App shell | MIT |
| [Koffi](https://koffi.dev) | Calling Windows | MIT |
| Sofia Sans Extra Condensed, Bodoni Moda, Outfit, Figtree, Instrument Sans, Anek Bangla | Clock, widget and interface type | SIL Open Font Licence 1.1, in [assets/fonts/LICENSES.txt](./assets/fonts/LICENSES.txt) |
| 33 photographs in `assets/ready` | Ready wallpapers | CC0, with each photographer named in [CREDITS.md](./assets/ready/CREDITS.md) |
| Coffee and rocket photos in `test/photos` | Tests and README pictures | CC0, from [scikit-image](https://github.com/scikit-image/scikit-image) |

Before charging money for the app, have the models' licences and their training data terms checked. HEIC pictures use HEVC, which has patents that may need a licence in a paid product.
