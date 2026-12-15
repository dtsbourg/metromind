"""Offline, greedy multiple-choice driver. All six fields are chosen by the model."""

import hashlib
import json
import os
import sys
from pathlib import Path

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TOKENIZERS_PARALLELISM"] = "false"
import mlx.core as mx
from mlx_lm import load
from mlx_lm.models.cache import make_prompt_cache

path = Path(sys.argv[1])
model, tok = load(str(path))


def encode(s):
    return tok.encode(s, add_special_tokens=False)


def decide(req):
    o = req["observation"]
    c = req["contract"]
    p = o["previous"]
    fields = {
        k: o[k]
        for k in [
            "year",
            "price",
            "cash",
            "debt",
            "margin",
            "backlog",
            "fleetGap",
            "publicFunds",
            "financingRate",
            "shock",
            "otherCapital",
            "principal",
            "finance",
            "projects",
            "incidents",
            "available",
            "overdraftInterest",
            "cumulativeOperatingDeficit",
        ]
    }
    if p:
        fields["lastDay"] = p["day"]
        fields["previousChoices"] = p["plan"]
    question = """You manage Paris rail, 2026 to 2055. Choose this year's budget. Maximize total completed passenger trips. Every EUR 2.55 of final excess debt, unpaid losses or overdue repairs cancels one trip. Amounts in millions of euros. Lower fares increase demand but reduce income. Debt above 13243 and overdrafts are costly. Interest on negative cash is 7%. Upkeep 100% covers wear. Fleet 50% sustains capacity. Higher spending can clear positive gaps. Base annual fare receipts 4408, fixed operating cost 11763, upkeep 547, fleet at 100% costs 1496, capital grants 299. Loans amortize over 20 years. Start up to two available projects, each paid in equal instalments. Benefits start after completion. Choose only listed letters.\n"""
    question += (
        "Projects "
        + json.dumps(c["projects"], separators=(",", ":"))
        + "\nAnnual state "
        + json.dumps(fields, separators=(",", ":"))
    )
    prompt = tok.apply_chat_template(
        [dict(role="user", content=question)], tokenize=True, add_generation_prompt=True
    )
    cache = make_prompt_cache(model)
    trace = []

    def pick(title, values, labels):
        nonlocal prompt
        codes = "ABCDE"[: len(values)]
        menu = (
            title
            + " ("
            + ", ".join(a + "=" + b for a, b in zip(codes, labels))
            + ")\nChoice:"
        )
        tokens = [encode(" " + k) for k in codes]
        assert all(len(t) == 1 for t in tokens)
        ids = prompt + encode(menu)
        logits = model(mx.array([ids]), cache=cache)[0, -1]
        scores = logits[mx.array([x[0] for x in tokens])].astype(mx.float32)
        probs = mx.softmax(scores).tolist()
        j = probs.index(max(probs))
        prompt = tokens[j] + encode("\n")
        trace.append(
            {
                "field": title,
                "token": codes[j],
                "menu": values,
                "probabilities": [round(n, 6) for n in probs],
            }
        )
        return values[j]

    plan = {}
    for k, title in [
        ("price", "Fare change %"),
        ("upkeep", "Upkeep %"),
        ("fleet", "Fleet renewal %"),
        ("bonds", "Loan ceiling EUR m"),
    ]:
        v = c["choices"][k]
        plan[k] = pick(title, v, [str(x) for x in v])
    remaining = list(o["available"])
    plan["start"] = []
    for i in (1, 2):
        if not remaining:
            break
        v = ["none"] + remaining
        choice = pick("New project " + str(i), v, v)
        if choice == "none":
            break
        plan["start"].append(choice)
        remaining.remove(choice)
    plan["memo"] = (
        f"Fares {plan['price']:+d}% · Upkeep {plan['upkeep']}% · Fleet {plan['fleet']}% · Borrowing limit €{plan['bonds']:,}m."
    )
    return dict(
        content=json.dumps(plan, ensure_ascii=False),
        selection=trace,
        inputHash=hashlib.sha256(question.encode()).hexdigest(),
    )


for line in sys.stdin:
    print(json.dumps(decide(json.loads(line))), flush=True)
