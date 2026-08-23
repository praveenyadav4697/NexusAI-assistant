"""Centralized exception handlers."""
from fastapi import Request, status
from fastapi.exceptions import HTTPException, RequestValidationError
from fastapi.responses import JSONResponse

from app.core.exceptions import NexusAIException


def _build_error_response(
    success: bool,
    message: str,
    error_code: str,
    status_code: int,
    details: dict | None = None,
) -> dict:
    return {
        "success": success,
        "message": message,
        "error_code": error_code,
        "details": details or {},
    }


async def nexusai_exception_handler(
    request: Request,
    exc: NexusAIException,
) -> JSONResponse:
    response = _build_error_response(
        success=False,
        message=exc.message,
        error_code=exc.error_code,
        status_code=exc.status_code,
    )
    return JSONResponse(
        status_code=exc.status_code,
        content=response,
    )


async def http_exception_handler(
    request: Request,
    exc: HTTPException,
) -> JSONResponse:
    error_code = exc.detail if isinstance(exc.detail, str) else "HTTP_ERROR"
    response = _build_error_response(
        success=False,
        message=exc.detail,
        error_code=error_code,
        status_code=exc.status_code,
    )
    return JSONResponse(
        status_code=exc.status_code,
        content=response,
    )


async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    details = {}
    for error in exc.errors():
        field = ".".join(str(loc) for loc in error.get("loc", []))
        details[field] = error.get("msg", "")

    response = _build_error_response(
        success=False,
        message="Validation error",
        error_code="VALIDATION_ERROR",
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        details=details,
    )
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content=response,
    )


async def generic_exception_handler(
    request: Request,
    exc: Exception,
) -> JSONResponse:
    response = _build_error_response(
        success=False,
        message="Internal server error",
        error_code="INTERNAL_ERROR",
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=response,
    )


def register_exception_handlers(app) -> None:
    app.add_exception_handler(NexusAIException, nexusai_exception_handler)
    app.add_exception_handler(HTTPException, http_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(Exception, generic_exception_handler)
