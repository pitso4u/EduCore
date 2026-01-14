import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { CreateAttendanceBatchDto } from '../src/modules/attendance/dto/create-attendance.dto';
import { AttendanceStatus } from '../src/modules/attendance/entities/attendance-record.entity';
import { AttendanceService } from '../src/modules/attendance/attendance.service';
import { JwtAuthGuard } from '../src/core/auth/guards/jwt-auth.guard';

describe('AttendanceController (e2e)', () => {
  let app: INestApplication;
  const mockAttendanceService = {
    markRegister: jest.fn().mockResolvedValue([{ id: '1', status: 'PRESENT' }]),
    getRegister: jest.fn().mockResolvedValue([{ id: '1', status: 'PRESENT' }]),
    getDailyStats: jest.fn(),
    getConsecutiveAbsences: jest.fn(),
  };

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
    .overrideProvider(AttendanceService)
    .useValue(mockAttendanceService)
    .overrideGuard(JwtAuthGuard)
    .useValue({ canActivate: () => {
        // Mock user injection
        return true; 
    }})
    .compile();

    app = moduleFixture.createNestApplication();
    
    // Add middleware to inject user if needed, or rely on Guard override if it handles logic.
    // However, controller accesses req.user.id.
    // We can use a global middleware or just mock the execution context in the guard?
    // Actually simpler: ValidationPipe is likely global.
    // req.user is usually set by Passport strategy.
    // If I mock the Guard to return true, req.user might be undefined.
    // I need to intercept the request and add user.
    
    app.use((req, res, next) => {
        req.user = { id: 'test-user-id', roles: ['TEACHER'] };
        next();
    });

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/attendance/register (POST)', () => {
    const batch: CreateAttendanceBatchDto = {
      // The DTO has @IsUUID() for classId.
      // So I must provide a valid UUID.
      classId: '123e4567-e89b-12d3-a456-426614174000',
      date: '2023-10-27',
      records: [
        {
          studentId: '123e4567-e89b-12d3-a456-426614174000',
          status: AttendanceStatus.PRESENT,
        },
      ],
    };

    return request(app.getHttpServer())
      .post('/attendance/register')
      .send(batch)
      .expect(201)
      .then((response) => {
          expect(Array.isArray(response.body)).toBe(true);
          expect(mockAttendanceService.markRegister).toHaveBeenCalled();
      });
  });

  it('/attendance/register (GET)', () => {
      return request(app.getHttpServer())
      .get('/attendance/register?classId=123e4567-e89b-12d3-a456-426614174000&date=2023-10-27')
      .expect(200)
      .then((response) => {
          expect(Array.isArray(response.body)).toBe(true);
          expect(mockAttendanceService.getRegister).toHaveBeenCalled();
      });
  });

  it('/attendance/stats/daily (GET)', () => {
    mockAttendanceService.getDailyStats = jest.fn().mockResolvedValue({ total: 10 });
    return request(app.getHttpServer())
      .get('/attendance/stats/daily?date=2023-10-27')
      .expect(200)
      .then((response) => {
          expect(response.body.total).toBe(10);
      });
  });

  it('/attendance/stats/trends (GET)', () => {
    mockAttendanceService.getConsecutiveAbsences = jest.fn().mockResolvedValue([]);
    return request(app.getHttpServer())
      .get('/attendance/stats/trends')
      .expect(200)
      .then((response) => {
          expect(Array.isArray(response.body)).toBe(true);
      });
  });
});
