import { Param, ParseUUIDPipe } from '@nestjs/common';

/** A `:name` route param that must be a UUID (400 otherwise). */
export function UUIDParam(name = 'id'): ParameterDecorator {
  return Param(name, new ParseUUIDPipe());
}
