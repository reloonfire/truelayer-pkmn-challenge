import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, timer } from 'rxjs';
import { retryWhen, mergeMap, scan } from 'rxjs/operators';

@Injectable()
export class RetryInterceptor implements NestInterceptor {
  private readonly maxRetries = 3;
  private readonly baseDelay = 1_000;

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      retryWhen((errors: Observable<Error>) =>
        errors.pipe(
          scan((count: number, error: Error) => {
            if (count >= this.maxRetries) throw error;
            const axiosError = error as {
              status?: number;
              response?: { status: number };
            };
            const status = axiosError.response?.status ?? axiosError.status;
            if (status && status < 500 && status !== 429) throw error;
            return count + 1;
          }, 0),
          mergeMap((count: number) => timer(2 ** count * this.baseDelay)),
        ),
      ),
    );
  }
}
