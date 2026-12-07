import unittest

from math_core.complex_functions import available_functions, evaluate


class TestAvailableFunctions(unittest.TestCase):

    def test_returns_nine_functions(self):
        functions = available_functions()
        self.assertEqual(len(functions), 9)

    def test_each_function_has_required_fields(self):
        for function in available_functions():
            with self.subTest(function=function):
                self.assertIn("id", function)
                self.assertIn("name", function)
                self.assertIn("formula", function)


class TestEvaluate(unittest.TestCase):

    def test_all_functions(self):
        test_cases = [
            ("identity", 2 + 3j, 2 + 3j),
            ("square", 2 + 3j, -5 + 12j),
            ("cube", 2 + 0j, 8 + 0j),
            ("reciprocal", 2 + 0j, 0.5 + 0j),
            ("exp", 0 + 0j, 1 + 0j),
            ("sin", 0 + 0j, 0 + 0j),
            ("cos", 0 + 0j, 1 + 0j),
            ("square_minus_one", 2 + 0j, 3 + 0j),
            ("shifted_reciprocal", 2 + 0j, 1 + 0j),
        ]

        for function_id, z, expected in test_cases:
            with self.subTest(function=function_id):
                result = evaluate(function_id, z)
                self.assertAlmostEqual(result.real, expected.real)
                self.assertAlmostEqual(result.imag, expected.imag)

    def test_unknown_function(self):
        with self.assertRaises(ValueError):
            evaluate("unknown", 1 + 0j)

    def test_division_by_zero(self):
        with self.assertRaises(ZeroDivisionError):
            evaluate("reciprocal", 0 + 0j)

    def test_shifted_reciprocal_singularity(self):
        with self.assertRaises(ZeroDivisionError):
            evaluate("shifted_reciprocal", 1 + 0j)

    def test_invalid_argument(self):
        with self.assertRaises(ValueError):
            evaluate("identity", "not a complex number")

    def test_infinite_argument(self):
        with self.assertRaises(ValueError):
            evaluate("identity", complex(float("inf"), 0))

    def test_nan_argument(self):
        with self.assertRaises(ValueError):
            evaluate("identity", complex(float("nan"), 0))

    def test_overflow(self):
        with self.assertRaises(ValueError):
            evaluate("exp", 1000 + 0j)


if __name__ == "__main__":
    unittest.main()
