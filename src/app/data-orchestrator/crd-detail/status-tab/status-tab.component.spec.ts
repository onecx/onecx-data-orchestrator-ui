import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing'
import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'

import { provideTranslateTestingService } from '@onecx/angular-testing'

import { StatusStatusEnum } from 'src/app/shared/generated'
import { StatusTabComponent } from './status-tab.component'

describe('StatusTabComponent', () => {
  let component: StatusTabComponent
  let fixture: ComponentFixture<StatusTabComponent>

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [],
      imports: [StatusTabComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateTestingService({
          de: require('/src/assets/i18n/de.json'),
          en: require('/src/assets/i18n/en.json')
        })
      ]
    }).compileComponents()
  }))

  beforeEach(() => {
    fixture = TestBed.createComponent(StatusTabComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('getSeverity', () => {
    it('should return warn when status is undefined', () => {
      expect(component.getSeverity(undefined)).toBe('warn')
    })

    it('should return success for CREATED status', () => {
      expect(component.getSeverity(StatusStatusEnum.Created)).toBe('success')
    })

    it('should return success for UPDATED status', () => {
      expect(component.getSeverity(StatusStatusEnum.Updated)).toBe('success')
    })

    it('should return danger for ERROR status', () => {
      expect(component.getSeverity(StatusStatusEnum.Error)).toBe('danger')
    })

    it('should return warn for UNDEFINED status', () => {
      expect(component.getSeverity(StatusStatusEnum.Undefined)).toBe('warn')
    })
  })
})
