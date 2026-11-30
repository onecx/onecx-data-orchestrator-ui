import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing'
import { ReactiveFormsModule } from '@angular/forms'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { BehaviorSubject, of } from 'rxjs'

import { provideTranslateTestingService } from '@onecx/angular-testing'
import { UserService } from '@onecx/angular-integration-interface'

import { UpdateHistoryComponent } from './update-history.component'

describe('UpdateHistoryComponent', () => {
  let component: UpdateHistoryComponent
  let fixture: ComponentFixture<UpdateHistoryComponent>
  const mockUserService = {
    lang$: new BehaviorSubject<string>('de'),
    getPermissions: jasmine.createSpy('getPermissions').and.returnValue(of(['CRD#VIEW', 'CRD#EDIT', 'CRD#TOUCH']))
  }
  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [],
      imports: [UpdateHistoryComponent, ReactiveFormsModule],
      providers: [
        provideHttpClientTesting(),
        provideTranslateTestingService({
          de: require('/src/assets/i18n/de.json'),
          en: require('/src/assets/i18n/en.json')
        }),
        { provide: UserService, useValue: mockUserService }
      ]
    }).compileComponents()
  }))

  beforeEach(() => {
    fixture = TestBed.createComponent(UpdateHistoryComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
})
