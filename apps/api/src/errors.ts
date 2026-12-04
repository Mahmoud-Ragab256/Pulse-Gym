import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common'
import { Prisma } from '@prisma/client'
@Catch(Prisma.PrismaClientKnownRequestError)
export class DatabaseErrors implements ExceptionFilter {
  catch(e: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const status =
      e.code === 'P2025'
        ? 404
        : e.code === 'P2002' || e.code === 'P2003' || e.code === 'P2034'
          ? 409
          : 500
    host
      .switchToHttp()
      .getResponse()
      .status(status)
      .json({
        statusCode: status,
        message:
          status === 404
            ? 'السجل غير متاح'
            : status === 409
              ? 'تعارض في السجل، حدّث الصفحة وحاول مجدداً'
              : 'تعذّر حفظ البيانات',
      })
  }
}
