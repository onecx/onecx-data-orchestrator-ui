import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { AsyncPipe } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { BehaviorSubject, catchError, finalize, map, Observable, of } from 'rxjs'

import { PrimeIcons, SelectItem } from 'primeng/api'
import { TooltipModule } from 'primeng/tooltip'
import { MessageModule } from 'primeng/message'

import {
  Action,
  AngularAcceleratorModule,
  DataAction,
  DataTableColumn,
  DiagramColumn,
  RowListGridData,
  ColumnType
} from '@onecx/angular-accelerator'
import { PortalMessageService, UserService } from '@onecx/angular-integration-interface'
import { PortalPageComponent } from '@onecx/angular-utils'

import {
  ContextKind,
  CrdResponse,
  DataAPIService,
  GenericCrd,
  GenericCrdStatusEnum,
  GetCustomResourcesByCriteriaRequestParams
} from 'src/app/shared/generated'
import { Utils } from 'src/app/shared/utils'
import { CrdDetailComponent } from '../crd-detail/crd-detail.component'
import { CrdCriteriaComponent } from './crd-criteria/crd-criteria.component'

export type ChangeMode = 'VIEW' | 'NEW' | 'EDIT'
type allCriteriaLists = { products: SelectItem[]; workspaces: SelectItem[] }

@Component({
  selector: 'app-crd-search',
  imports: [
    AsyncPipe,
    FormsModule,
    TranslateModule,
    TooltipModule,
    AngularAcceleratorModule,
    CrdCriteriaComponent,
    CrdDetailComponent,
    MessageModule,
    PortalPageComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './crd-search.component.html',
  styleUrls: ['./crd-search.component.scss']
})
export class CrdSearchComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef)
  private readonly translate = inject(TranslateService)
  private readonly user = inject(UserService)
  private readonly dataOrchestratorApi = inject(DataAPIService)
  private readonly msgService = inject(PortalMessageService)
  private readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)

  // dialog
  public loading = false
  public exceptionKey: string | undefined = undefined
  public changeMode: ChangeMode = 'VIEW'
  public actions$: Observable<Action[]> | undefined
  public criteria: GetCustomResourcesByCriteriaRequestParams = {}
  public additionalActions!: DataAction[]
  public displayDeleteDialog = false
  public displayDetailDialog = false
  public dateFormat: string
  public allCriteriaLists$: Observable<allCriteriaLists> | undefined
  public allItem: SelectItem | undefined
  private filterData = ''

  public crd: GenericCrd | undefined
  public crds$!: Observable<GenericCrd[]>
  public allMetaData$!: Observable<string>
  public filteredData$ = new BehaviorSubject<RowListGridData[]>([])
  public resultData$ = new BehaviorSubject<RowListGridData[]>([])
  public diagramColumn: DiagramColumn = { columnType: ColumnType.STRING, id: 'status' }
  public chartVisible = false

  public columns: DataTableColumn[] = [
    {
      id: 'status',
      nameKey: 'CRD.STATUS',
      tooltipKey: 'CRD.TOOLTIPS.STATUS',
      columnType: ColumnType.STRING,
      predefinedGroupKeys: ['ACTIONS.SEARCH.PREDEFINED_GROUP.DEFAULT', 'ACTIONS.SEARCH.PREDEFINED_GROUP.ALL'],
      sortable: true,
      filterable: true
    },
    {
      id: 'name',
      nameKey: 'CRD.NAME',
      tooltipKey: 'CRD.TOOLTIPS.NAME',
      columnType: ColumnType.STRING,
      predefinedGroupKeys: ['ACTIONS.SEARCH.PREDEFINED_GROUP.DEFAULT', 'ACTIONS.SEARCH.PREDEFINED_GROUP.ALL'],
      sortable: true,
      filterable: true
    },
    {
      id: 'kind',
      nameKey: 'CRD.TYPE',
      tooltipKey: 'CRD.TOOLTIPS.TYPE',
      columnType: ColumnType.STRING,
      predefinedGroupKeys: ['ACTIONS.SEARCH.PREDEFINED_GROUP.DEFAULT', 'ACTIONS.SEARCH.PREDEFINED_GROUP.ALL'],
      sortable: true,
      filterable: true
    },
    {
      id: 'version',
      nameKey: 'CRD.VERSION',
      tooltipKey: 'CRD.TOOLTIPS.VERSION',
      columnType: ColumnType.STRING,
      predefinedGroupKeys: ['ACTIONS.SEARCH.PREDEFINED_GROUP.DEFAULT', 'ACTIONS.SEARCH.PREDEFINED_GROUP.ALL'],
      sortable: true,
      filterable: true
    },
    {
      id: 'lastModified',
      nameKey: 'INTERNAL.MODIFICATION_DATE',
      tooltipKey: 'INTERNAL.TOOLTIPS.MODIFICATION_DATE',
      columnType: ColumnType.DATE,
      predefinedGroupKeys: ['ACTIONS.SEARCH.PREDEFINED_GROUP.DEFAULT', 'ACTIONS.SEARCH.PREDEFINED_GROUP.ALL'],
      sortable: true
    },
    {
      id: 'creationTimestamp',
      nameKey: 'INTERNAL.CREATION_DATE',
      tooltipKey: 'INTERNAL.TOOLTIPS.CREATION_DATE',
      columnType: ColumnType.DATE,
      predefinedGroupKeys: ['ACTIONS.SEARCH.PREDEFINED_GROUP.ALL'],
      sortable: true
    }
  ]

  constructor() {
    this.dateFormat = this.user.lang$.getValue() === 'de' ? 'dd.MM.yyyy HH:mm:ss' : 'M/d/yy, h:mm:ss a'
  }

  ngOnInit(): void {
    this.prepareActionButtons()
    this.initFilter()
    this.restoreStateFromQueryParams()
  }

  private initFilter() {
    this.resultData$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        map((array) => {
          if (this.filterData.trim()) {
            const lowerCaseFilter = this.filterData.toLowerCase()
            return array.filter((item) => {
              return ['kind', 'name', 'status'].some((key) => {
                const value = item[key]
                return value?.toString().toLowerCase().includes(lowerCaseFilter)
              })
            })
          } else {
            return array
          }
        })
      )
      .subscribe({
        next: (filteredData) => {
          this.filteredData$.next(filteredData)
        }
      })
  }

  private prepareActionButtons(): void {
    this.actions$ = this.translate.get(['ACTIONS.SEARCH.SHOW_DIAGRAM']).pipe(
      map((data) => {
        return [
          {
            label: data['ACTIONS.SEARCH.SHOW_DIAGRAM'],
            actionCallback: () => this.toggleChartVisibility(),
            icon: PrimeIcons.EYE,
            show: 'asOverflow',
            conditional: true,
            showCondition: false
          }
        ]
      })
    )
    this.additionalActions = [
      {
        id: 'view',
        labelKey: 'ACTIONS.VIEW.CRD',
        icon: 'pi pi-eye',
        permission: 'CRD#VIEW',
        callback: (event: any) => this.onDetail(event, 'VIEW')
      },
      {
        id: 'edit',
        labelKey: 'ACTIONS.EDIT.CRD',
        icon: 'pi pi-pencil',
        permission: 'CRD#EDIT',
        callback: (event) => this.onDetail(event, 'EDIT')
      },
      {
        id: 'touch',
        labelKey: 'ACTIONS.TOUCH.CRD',
        icon: 'pi pi-refresh',
        classes: ['p-button-danger'],
        permission: 'CRD#TOUCH',
        callback: (event) => this.onTouch(event)
      }
    ]
  }

  public toggleChartVisibility() {
    this.chartVisible = !this.chartVisible
  }

  /****************************************************************************
   *  SEARCH CRDs
   */
  public onSearch(criteria: GetCustomResourcesByCriteriaRequestParams, reuseCriteria = false): void {
    this.criteria = criteria
    if (!reuseCriteria) {
      if (criteria?.crdSearchCriteria?.name === '') criteria.crdSearchCriteria.name = undefined
    }
    this.updateSearchParamsFromState()
    this.loading = true
    this.exceptionKey = undefined
    this.crds$ = this.dataOrchestratorApi.getCustomResourcesByCriteria(criteria).pipe(
      map((data: CrdResponse) => {
        // manage missing status
        const modifiedData: GenericCrd[] = []
        data.customResources?.map((c) => {
          c.status = c.status ?? GenericCrdStatusEnum.Undefined
          modifiedData.push(c)
        })
        // sort
        modifiedData?.sort((a, b) => {
          // Errors on top of the list
          if (a.status === GenericCrdStatusEnum.Error && b.status !== GenericCrdStatusEnum.Error) {
            return -1
          }
          if (a.status !== GenericCrdStatusEnum.Error && b.status === GenericCrdStatusEnum.Error) {
            return 1
          }
          const dateA = new Date(a.lastModified!).getTime()
          const dateB = new Date(b.lastModified!).getTime()
          return dateB - dateA
        })
        this.resultData$.next(modifiedData as any)
        this.filteredData$.next(modifiedData as any)
        return modifiedData
      }),
      catchError((err) => {
        this.msgService.error({ summaryKey: 'ACTIONS.SEARCH.SEARCH_FAILED' })
        this.exceptionKey = 'EXCEPTIONS.HTTP_STATUS_' + Utils.mapping_error_status(err.status) + '.CRDS'
        console.error('getCustomResourcesByCriteria', err)
        return of([])
      }),
      finalize(() => (this.loading = false))
    )
  }

  public onCriteriaReset(): void {
    this.exceptionKey = undefined
    this.resultData$.next([])
    this.filteredData$.next([])
    this.criteria = { crdSearchCriteria: {} }
    this.updateSearchParamsFromState()
  }

  public onFilterChange(filter: string): void {
    this.filterData = filter
    this.resultData$.next(this.resultData$.value)
  }

  /****************************************************************************
   *  CHANGES
   */
  public onDetail(ev: RowListGridData, mode: ChangeMode): void {
    this.changeMode = mode
    this.crd = ev as GenericCrd
    this.displayDetailDialog = true
  }

  public onCloseDetail(refresh: boolean): void {
    this.displayDetailDialog = false
    this.crd = undefined
  }

  public onTouch(item: GenericCrd): void {
    if (item.kind && item.name) {
      this.dataOrchestratorApi.touchCrdByNameAndType({ name: item.name, type: item.kind as ContextKind }).subscribe({
        next: () => {
          this.msgService.success({ summaryKey: 'ACTIONS.TOUCH.MESSAGE.OK' })
        },
        error: () => this.msgService.error({ summaryKey: 'ACTIONS.TOUCH.MESSAGE.NOK' })
      })
    }
  }

  private updateSearchParamsFromState(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        name: this.criteria.crdSearchCriteria?.name,
        type: this.criteria.crdSearchCriteria?.type
      },
      replaceUrl: true,
      queryParamsHandling: 'merge'
    })
  }

  private restoreStateFromQueryParams(): void {
    const queryParams = this.route.snapshot.queryParams

    // If there are no query parameters, initialize the search with default criteria.
    if (!Object.keys(queryParams).length) {
      this.onSearch(
        {
          crdSearchCriteria: {
            name: undefined,
            type: [ContextKind.Data]
          }
        } as GetCustomResourcesByCriteriaRequestParams,
        true
      )
      return
    }
    // restore state from query parameters
    const criteria: GetCustomResourcesByCriteriaRequestParams = {
      crdSearchCriteria: {
        name: queryParams['name'] ?? undefined,
        type: Utils.asArray(queryParams['type']) as ContextKind[] | undefined
      }
    }
    this.criteria = criteria
    this.onSearch(criteria, true)
  }
}
