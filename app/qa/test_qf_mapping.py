import unittest
from audit_qf_mapping import fetch_page, compare

class Fake:
    def get(self, path, params):
        assert params["mushaf"] == 19
        i = params["page"]
        return {"verses": [{"verse_key": f"1:{i}", "words": [
            {"page_number": 1, "line_number": i, "position": 1, "char_type_name": "word",
             "code_v2": "&#xfb51;", "text_qpc_hafs": "بِسْمِ"}]}],
            "pagination": {"current_page": i, "total_pages": 2, "next_page": 2 if i == 1 else None}}

class MappingTest(unittest.TestCase):
    def test_pagination_entities(self):
        rows = fetch_page(Fake(), 1)
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0]["codes"], [0xFB51])
        self.assertTrue(compare(rows, rows)["identity_match"])
    def test_code_difference(self):
        rows = fetch_page(Fake(), 1)
        changed = [dict(rows[0], codes=[0xFB52]), rows[1]]
        self.assertEqual(compare(rows, changed)["differences"][0]["fields"], ["word_codes"])
    def test_missing_or_reordered(self):
        rows = fetch_page(Fake(), 1)
        self.assertFalse(compare(rows, rows[:1])["identity_match"])
        self.assertFalse(compare(rows, rows[::-1])["identity_match"])
    def test_duplicate(self):
        rows = fetch_page(Fake(), 1)
        with self.assertRaises(ValueError):
            compare(rows, [rows[0], rows[0]])
if __name__ == "__main__":
    unittest.main()
