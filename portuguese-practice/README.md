# Portuguese practice

European Portuguese practice in the browser. No build step. One unit so far: `units/introduce-yourself`.

Run it: `python3 -m http.server 8000` in this folder, then open http://localhost:8000.

- `unit.json` holds all of a unit's text. `*word*` marks Portuguese inside an English sentence.
- `dialogue.mp3` and `times.json` come from `tools/build_audio.py`: one recording per speaker, joined with a start and end time per line.
- Copy `config.example.json` to `config.json` and add your ElevenLabs agent link. It stays out of git, because anyone with the link can use the agent's minutes.
- Progress saves in the browser. When the app runs as a Claude artifact, it also saves to the viewer's private storage there, so it follows them between devices.
