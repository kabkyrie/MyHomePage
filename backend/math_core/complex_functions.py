from __future__ import annotations

import cmath
import math
from collections.abc import Callable
from typing import Final


ComplexFunction = Callable[[complex], complex]


_FUNCTIONS: Final[dict[str, tuple[str, str, ComplexFunction]]] = {
    "identity": (
        "Тождественное отображение",
        "f(z) = z",
        lambda z: z,
    ),
    "square": (
        "Квадрат",
        "f(z) = z²",
        lambda z: z**2,
    ),
    "cube": (
        "Куб",
        "f(z) = z³",
        lambda z: z**3,
    ),
    "reciprocal": (
        "Обратная функция",
        "f(z) = 1/z",
        lambda z: 1 / z,
    ),
    "exp": (
        "Экспонента",
        "f(z) = eᶻ",
        cmath.exp,
    ),
    "sin": (
        "Синус",
        "f(z) = sin(z)",
        cmath.sin,
    ),
    "cos": (
        "Косинус",
        "f(z) = cos(z)",
        cmath.cos,
    ),
    "square_minus_one": (
        "Квадрат минус единица",
        "f(z) = z² − 1",
        lambda z: z**2 - 1,
    ),
    "shifted_reciprocal": (
        "Сдвинутая обратная функция",
        "f(z) = 1/(z − 1)",
        lambda z: 1 / (z - 1),
    ),
}


def available_functions() -> list[dict[str, str]]:
    return [
        {
            "id": function_id,
            "name": name,
            "formula": formula,
        }
        for function_id, (name, formula, _) in _FUNCTIONS.items()
    ]


def evaluate(function_id: str, z: complex) -> complex:
    if function_id not in _FUNCTIONS:
        raise ValueError(f"Неизвестная функция: {function_id}")

    try:
        z = complex(z)
    except (TypeError, ValueError):
        raise ValueError("Аргумент должен быть комплексным числом.")

    if not math.isfinite(z.real) or not math.isfinite(z.imag):
        raise ValueError("Аргумент должен иметь конечные координаты.")

    function = _FUNCTIONS[function_id][2]

    try:
        result = function(z)
    except ZeroDivisionError:
        raise ZeroDivisionError(
            "Функция не определена в данной точке."
        )
    except OverflowError:
        raise ValueError(
            "Результат выходит за пределы численного диапазона."
        )

    if not math.isfinite(result.real) or not math.isfinite(result.imag):
        raise ValueError(
            "Результат выходит за пределы численного диапазона."
        )

    return result
