import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Response } from '@nestjs/common';

export interface Response<T> {
  data: T;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {

  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {

    const response = context.switchToHttp().getResponse()
    const downloadType = response.get('Content-Disposition')?.includes('attachment')

    const handle = next.handle()
    return downloadType ? handle : handle
      .pipe(map(data => ({
        statusCode: context.switchToHttp().getResponse().statusCode,
        ...data
      })));
  }
}