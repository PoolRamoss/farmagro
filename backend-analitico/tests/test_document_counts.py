"""
Tests for the helpers that count MongoDB documents in the services (app.utils.documents).

They pin the MongoDB rules that the helpers reproduce now that the repositories only find
documents: $unwind, $group with $sum: 1 and a descending $sort, $cond truthiness and BSON order.
"""
import unittest

from app.utils.documents import bson_order_key, counts_largest_first, is_truthy, unwound_values


class TestUnwoundValues(unittest.TestCase):
    """unwound_values follows $unwind: list items one by one, a single value as one item."""

    def test_lists_single_values_and_missing_fields(self):
        documents = [{"categories": ["A", "B"]}, {"categories": "C"}, {"categories": []}, {"categories": None}, {}]
        self.assertEqual(unwound_values(documents, "categories"), ["A", "B", "C"])

    def test_a_null_item_inside_a_list_is_kept(self):
        self.assertEqual(unwound_values([{"categories": [None, "A"]}], "categories"), [None, "A"])


class TestCountsLargestFirst(unittest.TestCase):
    """counts_largest_first follows $group with $sum: 1 and a descending $sort on the count."""

    def test_largest_group_first_and_ties_in_order_of_first_appearance(self):
        self.assertEqual(counts_largest_first(["B", "A", "C", "A", None, "C"]),
                         [("A", 2), ("C", 2), ("B", 1), (None, 1)])

    def test_no_values_gives_no_groups(self):
        self.assertEqual(counts_largest_first([]), [])


class TestIsTruthy(unittest.TestCase):
    """is_truthy follows $cond: false, null, a missing field and 0 are false."""

    def test_false_values(self):
        self.assertEqual([is_truthy(field_value) for field_value in (None, False, 0, 0.0)], [False] * 4)

    def test_true_values(self):
        self.assertEqual([is_truthy(field_value) for field_value in (True, 1, "", "no", [], {})], [True] * 6)


class TestBsonOrderKey(unittest.TestCase):
    """bson_order_key sorts mixed values as $sort does: null, numbers, strings, then the rest."""

    def test_null_numbers_strings_and_booleans(self):
        mixed_values = ["II", True, 3, None, "I", 1.5]
        self.assertEqual(sorted(mixed_values, key=bson_order_key), [None, 1.5, 3, "I", "II", True])


if __name__ == "__main__":
    unittest.main()
