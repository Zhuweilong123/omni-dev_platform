"""Export the packaged predictions used by the platform's offline replay."""

import json
from pathlib import Path
from zipfile import ZipFile


PORTAL = Path(__file__).resolve().parents[1]
SOURCE = PORTAL.parent / "model/ssvep-lee2019-four-class-offline-reproduction.zip"
OUTPUT = PORTAL / "src/features/models/lee2019-replay.json"
METHODS = ("cca_1s", "etrca_1s")
SUBJECTS = ("S001", "S002", "S003")


def main():
    with ZipFile(SOURCE) as archive:
        raw = archive.read("lee2019-offline-reproduction/outputs/classifier-output.jsonl")
    groups = {subject: {method: {} for method in METHODS} for subject in SUBJECTS}
    for row in map(json.loads, raw.splitlines()):
        trial = row["test_trial"]
        group = groups[row["subject"]][row["method"]]
        actual, predicted = row["true_class"], row["predicted_class"]
        if trial in group or actual not in range(1, 5) or predicted not in range(1, 5):
            raise ValueError(f"Unexpected trial: {row}")
        group[trial] = [actual, predicted]

    lines = ["{"]
    for subject, methods in groups.items():
        lines.append(f'  "{subject}": {{')
        for method, trials in methods.items():
            if set(trials) != set(range(1, 101)):
                raise ValueError(f"Incomplete run: {subject}, {method}")
            pairs = json.dumps([trials[i] for i in range(1, 101)], separators=(",", ":"))
            lines.append(f'    "{method}": {pairs}' + ("," if method != METHODS[-1] else ""))
        lines.append("  }" + ("," if subject != SUBJECTS[-1] else ""))
    lines.append("}")
    OUTPUT.write_text("\n".join(lines) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
