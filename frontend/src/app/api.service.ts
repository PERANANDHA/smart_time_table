import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { timeout } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private apiUrl = 'http://localhost:5000/api';
  /** Max time (ms) we wait for a generate response before failing fast */
  private readonly GENERATE_TIMEOUT = 30_000;

  constructor(private http: HttpClient) {}

  // Teachers
  getTeachers(): Observable<any[]>          { return this.http.get<any[]>(`${this.apiUrl}/teachers`); }
  addTeacher(data: any): Observable<any>    { return this.http.post<any>(`${this.apiUrl}/teachers`, data); }
  deleteTeacher(id: number): Observable<any>{ return this.http.delete<any>(`${this.apiUrl}/teachers/${id}`); }

  // Subjects
  getSubjects(): Observable<any[]>          { return this.http.get<any[]>(`${this.apiUrl}/subjects`); }
  addSubject(data: any): Observable<any>    { return this.http.post<any>(`${this.apiUrl}/subjects`, data); }
  deleteSubject(id: number): Observable<any>{ return this.http.delete<any>(`${this.apiUrl}/subjects/${id}`); }

  // Rooms
  getRooms(): Observable<any[]>             { return this.http.get<any[]>(`${this.apiUrl}/rooms`); }
  addRoom(data: any): Observable<any>       { return this.http.post<any>(`${this.apiUrl}/rooms`, data); }
  deleteRoom(id: number): Observable<any>   { return this.http.delete<any>(`${this.apiUrl}/rooms/${id}`); }

  // Timetable — with a 30 s client-side timeout so the button never stays stuck
  generateTimetable(): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/generate`, {}).pipe(
      timeout(this.GENERATE_TIMEOUT)
    );
  }
  getTimetable(): Observable<any[]>  { return this.http.get<any[]>(`${this.apiUrl}/generate/view`); }
  clearAllData(): Observable<any>    { return this.http.delete<any>(`${this.apiUrl}/generate/clear`); }
}
