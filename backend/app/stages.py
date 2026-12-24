from collections.abc import Iterable
from enum import StrEnum


class Stage(StrEnum):
    """The stages of a deal, in order."""

    NEW = "New"
    QUALIFIED = "Qualified"
    PROPOSAL = "Proposal"
    NEGOTIATION = "Negotiation"
    WON = "Won"
    LOST = "Lost"


CLOSED_STAGES = (Stage.WON, Stage.LOST)
OPEN_STAGES = tuple(stage for stage in Stage if stage not in CLOSED_STAGES)

USUAL_PROBABILITY = {
    Stage.NEW: 10,
    Stage.QUALIFIED: 25,
    Stage.PROPOSAL: 50,
    Stage.NEGOTIATION: 75,
    Stage.WON: 100,
    Stage.LOST: 0,
}


def expected_revenue(deals: Iterable[tuple[int, int]]) -> int:
    """Each value times its probability, added up and then rounded to the nearest dollar.

    Whole numbers all the way, with halves rounded up, so the pipeline in the browser agrees.
    """
    return (sum(value * probability for value, probability in deals) + 50) // 100
