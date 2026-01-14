import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { Roles } from '../../core/auth/decorators/roles.decorator';
import { RoleType } from '../../core/identity/entities/role.entity';
import { CreateAttendanceBatchDto } from './dto/create-attendance.dto';

@ApiTags('Attendance')
@Controller('attendance')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('register')
  @ApiOperation({ summary: 'Mark attendance register (batch)' })
  @UseGuards(RolesGuard)
  @Roles(RoleType.PRINCIPAL, RoleType.ADMIN, RoleType.TEACHER)
  async markRegister(@Body() batch: CreateAttendanceBatchDto, @Request() req) {
    return this.attendanceService.markRegister(batch, req.user.id);
  }

  @Get('register')
  @ApiOperation({ summary: 'Get attendance register for class and date' })
  async getRegister(
    @Query('classId') classId: string,
    @Query('date') date: string,
  ) {
    return this.attendanceService.getRegister(classId, new Date(date));
  }

  @Get('stats/daily')
  @ApiOperation({ summary: 'Get daily attendance statistics' })
  async getDailyStats(
    @Query('date') date: string,
    @Query('classId') classId?: string,
  ) {
    return this.attendanceService.getDailyStats(new Date(date), classId);
  }

  @Get('stats/trends')
  @ApiOperation({ summary: 'Get students with consecutive absences' })
  async getConsecutiveTrends(
    @Query('threshold') threshold?: number,
  ) {
    return this.attendanceService.getConsecutiveAbsences(threshold ? Number(threshold) : undefined);
  }

  @Post('records')
  @ApiOperation({ summary: 'Record attendance' })
  async recordAttendance(@Body() data: any, @Request() req) {
    return this.attendanceService.recordAttendance({
      ...data,
      recordedById: req.user.id,
    });
  }

  @Get('students/:id/records')
  @ApiOperation({ summary: 'Get attendance records for a student' })
  async getStudentAttendance(
    @Param('id') id: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.attendanceService.getStudentAttendance(
      id,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Get('classes/:classId/records')
  @ApiOperation({ summary: 'Get attendance for a class on a specific date' })
  async getClassAttendance(
    @Param('classId') classId: string,
    @Query('date') date: string,
  ) {
    return this.attendanceService.getClassAttendance(classId, new Date(date));
  }

  @Get('students/:id/trends')
  @ApiOperation({ summary: 'Get attendance trends for a student' })
  async getTrends(
    @Param('id') id: string,
    @Query('days') days?: number,
  ) {
    return this.attendanceService.getAttendanceTrends(id, days);
  }

  @Post('scan-in')
  @ApiOperation({ summary: 'Scan student card to check in (morning)' })
  @UseGuards(RolesGuard)
  @Roles(RoleType.PRINCIPAL, RoleType.ADMIN, RoleType.TEACHER)
  async scanIn(
    @Body() body: { cardNumber: string; expectedCheckInTime?: string },
    @Request() req,
  ) {
    return this.attendanceService.scanIn(
      body.cardNumber,
      req.user.id,
      body.expectedCheckInTime,
    );
  }

  @Post('scan-out')
  @ApiOperation({ summary: 'Scan student card to check out (afternoon)' })
  @UseGuards(RolesGuard)
  @Roles(RoleType.PRINCIPAL, RoleType.ADMIN, RoleType.TEACHER)
  async scanOut(
    @Body() body: { cardNumber: string },
    @Request() req,
  ) {
    return this.attendanceService.scanOut(body.cardNumber, req.user.id);
  }

  @Post('close-day')
  @ApiOperation({ summary: 'Close the day and mark absent students' })
  @UseGuards(RolesGuard)
  @Roles(RoleType.PRINCIPAL, RoleType.ADMIN, RoleType.TEACHER)
  async closeDay(
    @Body() body: { classId?: string; expectedCheckInTime?: string },
    @Request() req,
  ) {
    return this.attendanceService.closeDay(
      req.user.id,
      body.classId,
      body.expectedCheckInTime,
    );
  }

  @Post('auto-checkout')
  @ApiOperation({ summary: 'Automatically check out all present students at configured time' })
  @UseGuards(RolesGuard)
  @Roles(RoleType.PRINCIPAL, RoleType.ADMIN)
  async autoCheckOut(
    @Body() body: { checkOutTime?: string },
  ) {
    const count = await this.attendanceService.autoCheckOut(body.checkOutTime);
    return { message: `${count} students checked out automatically`, count };
  }

  @Post('excused')
  @ApiOperation({ summary: 'Mark a student as excused (given permission)' })
  @UseGuards(RolesGuard)
  @Roles(RoleType.PRINCIPAL, RoleType.ADMIN, RoleType.TEACHER)
  async markExcused(
    @Body() body: {
      studentId: string;
      date: string;
      reason: string;
    },
    @Request() req,
  ) {
    return this.attendanceService.markExcused(
      body.studentId,
      new Date(body.date),
      body.reason,
      req.user.id,
    );
  }
}
