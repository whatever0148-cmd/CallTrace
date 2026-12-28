# CallTrace

A silent, offline experiment for 12 Days of AI, AI for Planet. Change how often a classifier looks at a signal and see how the reported event count changes. Every signal is synthetic. The known intervals are the generator's start and end times.

## Run it

1. Keep index.html, style.css, model.js and app.js together.
2. Open index.html in a modern browser. No installation, microphone, network or playback is needed.
3. To verify the model, run `node --test test.js` in this folder with Node.js 24.

## Walkthrough

1. Start on One chirp. The generator inserts a rising sweep from 1.80 to 2.20 seconds. Three windows score at least 0.50. They merge into a single interval from 1.20 to 2.80 seconds. Even the right count has imprecise boundaries.
2. Move the stride to 800 ms. One window now fires on the same samples. At 100 ms, nine fire.
3. Reset and choose Close pair. Four hits create one event. Turn off Join touching windows. Two groups meet at exactly 2.00 seconds, so the stricter rule preserves both. Try 200 ms. Now the groups overlap and the stricter rule fails too.
4. Compare Faint chirp with Silence. Both give zero hits. Only the former has a known chirp.
5. Inspect a window below the chart to see its measured features and score. The orange bars show positive windows only. The selector includes every window.

## How it works

model.js generates four seconds at 4,000 samples per second. The waveform shows the actual minimum and maximum sample in each display column. Each complete 800 ms window starts one stride after the last. Any incomplete tail is omitted.

Each of 16 blocks passes a tonal check if its sum of squared samples exceeds 0.35 and its two-sample lag product sum divided by energy is below −0.32. Zero crossings give a rough frequency estimate. The model uses the number of tonal blocks divided by eight, the last minus first tonal frequency divided by 500 Hz, and the positive part of that change divided by 500 Hz. Missing changes are zero. A logistic regression fits these three weights and an intercept using 300 full-batch gradient updates from zero. The hit threshold is 0.50. No annotation or time coordinate enters the classifier.

The seeded generator makes 600 training windows (seed 711) and 240 separate test windows (seed 1999). Half contain rising sweeps. The rest contain falling sweeps, steady tones or noise. The four demonstration scenes use a separate seed, 973. Test and training data share a generator. These scores cannot establish wildlife performance.

| Synthetic holdout | Hit | Below threshold |
| --- | ---: | ---: |
| Rising sweep | 112 | 8 |
| Other | 9 | 111 |

The unit of evaluation is one generated window. A merged event is the union of a chain of positive windows. Whether touching endpoints join is optional. The demo does not infer species, population or individual animals. Independent field annotations and licensed recordings would be needed for field evaluation.

## Credits

Muhammad Ahmad, solo entrant. OpenAI Codex assisted with implementation, testing and writing. Original generated samples, classifier, interface and vector mark. No external recordings, pretrained weights or libraries. [BirdNET Analyzer](https://github.com/birdnet-team/BirdNET-Analyzer) is background context for acoustic detection. CallTrace uses its own small model. Interval merging is an established technique.
