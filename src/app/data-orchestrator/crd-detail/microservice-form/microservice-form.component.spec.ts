import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing'
import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ReactiveFormsModule } from '@angular/forms'
import { CheckboxModule } from 'primeng/checkbox'
import { BehaviorSubject, of } from 'rxjs'

import { provideTranslateTestingService } from '@onecx/angular-testing'
import { UserService } from '@onecx/angular-integration-interface'

import { CustomResourceMicroservice, StatusStatusEnum } from 'src/app/shared/generated'
import { MicroserviceFormComponent } from './microservice-form.component'

describe('MicroserviceFormComponent', () => {
  let component: MicroserviceFormComponent
  let fixture: ComponentFixture<MicroserviceFormComponent>
  const mockUserService = {
    lang$: new BehaviorSubject<string>('de'),
    getPermissions: jasmine.createSpy('getPermissions').and.returnValue(of(['CRD#VIEW', 'CRD#EDIT', 'CRD#TOUCH']))
  }
  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [],
      imports: [MicroserviceFormComponent, ReactiveFormsModule, CheckboxModule],
      providers: [
        provideHttpClient(),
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
    fixture = TestBed.createComponent(MicroserviceFormComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('should initialize form group with default values', () => {
    expect(component.formGroup.controls['metadataName'].value).toBeNull()
    expect(component.formGroup.controls['kind'].value).toBeNull()
    expect(component.formGroup.controls['appId'].value).toBeNull()
    expect(component.formGroup.controls['description'].value).toBeNull()
    expect(component.formGroup.controls['specName'].value).toBeNull()
    expect(component.formGroup.controls['version'].value).toBeNull()
    expect(component.formGroup.controls['productName'].value).toBeNull()
    expect(component.formGroup.controls['type'].value).toBeNull()
  })

  it('should disable form controls in VIEW mode', () => {
    component.changeMode = 'VIEW'
    component.ngOnChanges()
    expect(component.formGroup.disabled).toBeTrue()
  })

  it('should enable form controls in EDIT mode except apiVersion, metadataName, and kind', () => {
    component.changeMode = 'EDIT'
    component.ngOnChanges()
    expect(component.formGroup.enabled).toBeTrue()
    expect(component.formGroup.controls['metadataName'].disabled).toBeTrue()
    expect(component.formGroup.controls['kind'].disabled).toBeTrue()
  })

  it('should fill form with microserviceCrd values', () => {
    const mockMicroserviceCrd: CustomResourceMicroservice = {
      apiVersion: 'v1',
      kind: 'Microservice',
      metadata: { name: 'testName', namespace: '' },
      spec: {
        appId: 'testAppId',
        description: 'testDescription',
        name: 'testSpecName',
        version: 'testVersion',
        productName: 'testProductName',
        type: 'testType'
      },
      status: { status: StatusStatusEnum.Created }
    }
    component.microserviceCrd = mockMicroserviceCrd
    component.ngOnChanges()
    expect(component.formGroup.controls['metadataName'].value).toBe('testName')
    expect(component.formGroup.controls['appId'].value).toBe('testAppId')
    expect(component.formGroup.controls['description'].value).toBe('testDescription')
    expect(component.formGroup.controls['specName'].value).toBe('testSpecName')
    expect(component.formGroup.controls['version'].value).toBe('testVersion')
    expect(component.formGroup.controls['productName'].value).toBe('testProductName')
    expect(component.formGroup.controls['type'].value).toBe('testType')
  })
})
