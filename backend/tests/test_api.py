import os
import unittest

os.environ.setdefault(
    "FLASK_SECRET_KEY",
    "test-secret-key-for-unit-tests"
)

from app import app


class UnauthenticatedAPITests(unittest.TestCase):

    def setUp(self):
        self.client = app.test_client()

    def test_functions_requires_authentication(self):
        response = self.client.get("/api/functions")
        self.assertEqual(response.status_code, 401)

    def test_evaluate_requires_authentication(self):
        response = self.client.post(
            "/api/evaluate",
            json={
                "function_id": "square",
                "real": 2,
                "imag": 3
            }
        )
        self.assertEqual(response.status_code, 401)


class AuthenticatedAPITests(unittest.TestCase):

    def setUp(self):
        app.config["TESTING"] = True
        self.client = app.test_client()

        with self.client.session_transaction() as session:
            session["user"] = {
                "id": "test-user",
                "login": "tester"
            }

    def test_get_functions(self):
        response = self.client.get("/api/functions")

        self.assertEqual(response.status_code, 200)

        data = response.get_json()
        self.assertEqual(len(data["functions"]), 9)

    def test_evaluate_square(self):
        response = self.client.post(
            "/api/evaluate",
            json={
                "function_id": "square",
                "real": 2,
                "imag": 3
            }
        )

        self.assertEqual(response.status_code, 200)

        data = response.get_json()

        self.assertAlmostEqual(data["result"]["real"], -5)
        self.assertAlmostEqual(data["result"]["imag"], 12)
        self.assertAlmostEqual(data["modulus"], 13)

    def test_zero_has_no_argument(self):
        response = self.client.post(
            "/api/evaluate",
            json={
                "function_id": "square_minus_one",
                "real": 1,
                "imag": 0
            }
        )

        self.assertEqual(response.status_code, 200)

        data = response.get_json()

        self.assertAlmostEqual(data["modulus"], 0)
        self.assertIsNone(data["argument"]["radians"])
        self.assertIsNone(data["argument"]["degrees"])

    def test_singularity_returns_422(self):
        response = self.client.post(
            "/api/evaluate",
            json={
                "function_id": "shifted_reciprocal",
                "real": 1,
                "imag": 0
            }
        )

        self.assertEqual(response.status_code, 422)

    def test_unknown_function_returns_400(self):
        response = self.client.post(
            "/api/evaluate",
            json={
                "function_id": "unknown",
                "real": 1,
                "imag": 0
            }
        )

        self.assertEqual(response.status_code, 400)

    def test_invalid_coordinates_return_400(self):
        response = self.client.post(
            "/api/evaluate",
            json={
                "function_id": "identity",
                "real": "not a number",
                "imag": 0
            }
        )

        self.assertEqual(response.status_code, 400)

    def test_invalid_json_returns_400(self):
        response = self.client.post(
            "/api/evaluate",
            data="not json",
            content_type="application/json"
        )

        self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
