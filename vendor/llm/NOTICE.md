# Key Chat model runtime (vendored)

- `Qwen3.5-0.8B, Qwen3.5-4B and MiniCPM5-2B `*_cs1k-webgpu.wasm`: WebGPU kernels from https://github.com/mlc-ai/binary-mlc-llm-libs (web-llm-models/v0_2_87/base), Apache License 2.0, fetched 2026-12-01.
- `../webllm/web-llm.js`: @mlc-ai/web-llm 0.2.89, Apache License 2.0, https://github.com/mlc-ai/web-llm.
- Model weights are not stored here (some files exceed GitHub's 100 MB limit). The phone downloads them once from https://huggingface.co/mlc-ai (Qwen3.5 by the Qwen team and MiniCPM5 by OpenBMB, both Apache License 2.0) when the user taps Download; after that the model runs offline.
