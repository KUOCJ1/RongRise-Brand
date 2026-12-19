import unittest
from design_lint import new_violations, signature

R4 = "R4_近似色"
KNOWN = "#f5f5f5(2)≈#ffffff(2) ΔE=3.5"

class DesignLintTest(unittest.TestCase):
    def test_existing_pair_is_order_independent(self):
        current = "#ffffff(2)≈#f5f5f5(2) ΔE=3.5"
        self.assertEqual(new_violations(signature({R4: [current]}), {R4: {KNOWN: 1}}), [])

    def test_existing_pair_ignores_counts_and_hex_spelling(self):
        current = "#FFF(8)≈#F5F5F5(3) ΔE=3.5"
        self.assertEqual(new_violations(signature({R4: [current]}), {R4: {KNOWN: 1}}), [])

    def test_new_similar_pair_keeps_diagnostic(self):
        current = "#f5f5f5(2)≈#f4f4f4(2) ΔE=0.4"
        self.assertEqual(new_violations(signature({R4: [current]}), {R4: {KNOWN: 1}}),
                         [f"{R4} → 新色對：{current}"])

    def test_non_r4_rules_keep_existing_file_and_count_behavior(self):
        for rule in ("R1_硬寫色碼", "R2_任意字級", "R3_inline_style"):
            known = {rule: {"old.tsx": 2}}
            with self.subTest(rule=rule):
                self.assertEqual(new_violations({rule: {"old.tsx": 4}}, known), [])
                self.assertEqual(new_violations({rule: {"old.tsx": 5, "new.tsx": 1}}, known),
                                 [f"{rule} → old.tsx 增加 2→5", f"{rule} → 新檔案：new.tsx"])

if __name__ == "__main__":
    unittest.main()
